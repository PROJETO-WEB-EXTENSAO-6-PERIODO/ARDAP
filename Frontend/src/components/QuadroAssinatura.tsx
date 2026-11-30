import { useEffect, useRef } from "react";
import SignaturePad from "signature_pad";

// Limita o PNG enviado: telas com zoom alto gerariam imagens enormes.
const LARGURA_MAX = 1000;

function exportar(canvas: HTMLCanvasElement) {
  const escala = Math.min(1, LARGURA_MAX / canvas.width);
  if (escala === 1) return canvas.toDataURL("image/png");
  const menor = document.createElement("canvas");
  menor.width = Math.round(canvas.width * escala);
  menor.height = Math.round(canvas.height * escala);
  menor.getContext("2d")?.drawImage(canvas, 0, 0, menor.width, menor.height);
  return menor.toDataURL("image/png");
}

/** Area onde a pessoa assina com o mouse. Emite a data URL a cada traco. */
export function QuadroAssinatura({
  onChange,
  invalido = false,
}: {
  onChange: (dataUrl: string) => void;
  invalido?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pad = new SignaturePad(canvas, {
      minWidth: 1.2,
      maxWidth: 3.2,
      penColor: "#1A1A1A",
    });

    // O canvas precisa ter o tamanho real em pixels da tela, senao o traco fica borrado.
    function ajustar() {
      if (!canvas) return;
      const proporcao = Math.max(window.devicePixelRatio || 1, 1);
      const largura = Math.round(canvas.offsetWidth * proporcao);
      const altura = Math.round(canvas.offsetHeight * proporcao);
      if (canvas.width === largura && canvas.height === altura) return;
      const tracos = pad.toData();
      canvas.width = largura;
      canvas.height = altura;
      canvas.getContext("2d")?.scale(proporcao, proporcao);
      pad.fromData(tracos);
    }

    function terminouTraco() {
      if (canvas) onChangeRef.current(exportar(canvas));
    }

    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(canvas);
    pad.addEventListener("endStroke", terminouTraco);
    return () => {
      observador.disconnect();
      pad.removeEventListener("endStroke", terminouTraco);
      pad.off();
    };
  }, []);

  return (
    <div
      className={`forcar-claro relative h-48 w-full overflow-hidden rounded-xl border bg-superficie shadow-inner ${
        invalido ? "border-red-400 bg-red-50" : "border-gray-300"
      }`}
    >
      <div className="pointer-events-none absolute bottom-10 left-8 right-8 h-px bg-gray-300"></div>
      <span className="pointer-events-none absolute bottom-3 w-full text-center text-xs text-gray-400">
        Assine acima da linha usando o mouse
      </span>
      <canvas
        ref={canvasRef}
        aria-label="Quadro de assinatura"
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      />
    </div>
  );
}
