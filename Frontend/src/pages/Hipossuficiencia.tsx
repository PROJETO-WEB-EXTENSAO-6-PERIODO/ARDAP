import { useEffect, useRef, useState } from "react";
import type { Anexo } from "../components/AnexosHipossuficiencia";
import { Aviso, emailValido, ErroCampo } from "../components/Avisos";
import { BotaoExcluir } from "../components/BotaoExcluir";
import { CampoAssinatura } from "../components/CampoAssinatura";
import { CarregandoFormulario } from "../components/CarregandoFormulario";
import { Header } from "../components/Header";
import { Selecao } from "../components/Selecao";
import { useEdicao, type DadosRegistro } from "../hooks/useEdicao";
import { ARQUIVO_MAX_BYTES, lerBase64 } from "../services/arquivos";
import { hojeISO } from "../services/datas";
import { apenasTexto, documento } from "../services/campos";
import { AcoesFormulario } from "../components/Botoes";
import { CabecalhoFormulario, CaixaTermo, LayoutFormulario, Secao, Toggle, inputCls, type InfoSecao } from "../components/Formulario";




const MAX_ANEXOS = 4;
const ANEXO_TIPOS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const TIPOS_DOC = [
  { value: "", label: "Selecione..." },
  { value: "rg", label: "RG" },
  { value: "cpf", label: "CPF" },
  { value: "cnh", label: "CNH" },
  { value: "passaporte", label: "Passaporte" },
  { value: "rne", label: "RNE" },
  { value: "outro", label: "Outro" },
];
const OPCOES_DOC = TIPOS_DOC.map((t) => ({ valor: t.value, rotulo: t.label }));

export function Hipossuficiencia() {
  const [nomeRepresentante, setNomeRepresentante] = useState("");
  const [documentoRepresentante, setDocumentoRepresentante] = useState("");
  const [tipoDocumentoRepresentante, setTipoDocumentoRepresentante] = useState("");
  const [emailRepresentante, setEmailRepresentante] = useState("");

  const [nomeImigrante, setNomeImigrante] = useState("");
  const [documentoImigrante, setDocumentoImigrante] = useState("");
  const [tipoDocumentoImigrante, setTipoDocumentoImigrante] = useState("");
  const [emailImigrante, setEmailImigrante] = useState("");

  const [naoTrabalho, setNaoTrabalho] = useState(false);
  const [naoRenda, setNaoRenda] = useState(false);
  const [rendaMeioSalario, setRendaMeioSalario] = useState(false);
  // registros antigos: o "outro motivo" e mantido ao editar, sem campo na tela
  const [outroMotivoLegado, setOutroMotivoLegado] = useState<string | null>(null);

  const [localDeclaracao, setLocalDeclaracao] = useState("");
  const [dataDeclaracao, setDataDeclaracao] = useState("");
  const [assinatura, setAssinatura] = useState("");
  const [urlAssinatura, setUrlAssinatura] = useState<string | null>(null);
  const [anexosSalvos, setAnexosSalvos] = useState<Anexo[]>([]);
  const [anexoFiles, setAnexoFiles] = useState<File[]>([]);
  const [anexoErro, setAnexoErro] = useState("");
  const anexoInput = useRef<HTMLInputElement>(null);
  const totalAnexos = anexosSalvos.length + anexoFiles.length;

  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  useEffect(() => {
    setDataDeclaracao(hojeISO());
    setLocalDeclaracao("Paulo Afonso");
  }, []);

  function resetForm() {
    setNomeRepresentante("");
    setDocumentoRepresentante("");
    setTipoDocumentoRepresentante("");
    setEmailRepresentante("");
    setNomeImigrante("");
    setDocumentoImigrante("");
    setTipoDocumentoImigrante("");
    setEmailImigrante("");
    setNaoTrabalho(false);
    setNaoRenda(false);
    setRendaMeioSalario(false);
    setOutroMotivoLegado(null);
    setLocalDeclaracao("Paulo Afonso");
    setDataDeclaracao(hojeISO());
    setAssinatura("");
    setUrlAssinatura(null);
    setAnexosSalvos([]);
    setAnexoFiles([]);
    setAnexoErro("");
    setTriedSubmit(false);
    setFormError("");
  }

  function preencher(d: DadosRegistro) {
    setNomeRepresentante(d.nome_representante ?? "");
    setDocumentoRepresentante(d.documento_representante ?? "");
    setTipoDocumentoRepresentante(d.tipo_documento_representante ?? "");
    setEmailRepresentante(d.email_representante ?? "");
    setNomeImigrante(d.nome_imigrante ?? "");
    setDocumentoImigrante(d.documento_imigrante ?? "");
    setTipoDocumentoImigrante(d.tipo_documento_imigrante ?? "");
    setEmailImigrante(d.email_imigrante ?? "");
    setNaoTrabalho(d.nao_possui_trabalho_remunerado === true);
    setNaoRenda(d.nao_possui_renda === true);
    setRendaMeioSalario(d.renda_ate_meio_salario_per_capita === true);
    setOutroMotivoLegado(d.outro_motivo ?? null);
    setLocalDeclaracao(d.local_declaracao ?? "");
    setDataDeclaracao(d.data_declaracao ?? "");
    setAssinatura(d.assinatura_representante ?? "");
    setUrlAssinatura(d.assinatura_representante_url ?? null);
    setAnexosSalvos(d.anexos ?? []);
  }

  const { idEdicao, editando, carregado, erroCarga, salvar, cancelarPara } = useEdicao(
    "hipossuficiencias",
    preencher,
  );

  function escolherAnexos(arquivos: File[]) {
    if (anexoInput.current) anexoInput.current.value = "";
    setAnexoErro("");
    const recusado = arquivos.find(
      (f) => !ANEXO_TIPOS.includes(f.type) || f.size > ARQUIVO_MAX_BYTES,
    );
    if (recusado) {
      setAnexoErro(`${recusado.name}: envie PDF, JPG, PNG ou WebP de até 5 MB.`);
    } else if (totalAnexos + arquivos.length > MAX_ANEXOS) {
      setAnexoErro(`São permitidos no máximo ${MAX_ANEXOS} documentos.`);
    } else {
      setAnexoFiles((atuais) => [...atuais, ...arquivos]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSuccess(false);
    setTriedSubmit(true);

    if (!nomeRepresentante.trim()) {
      setFormError("Informe o nome do representante legal.");
      return;
    }
    if (!nomeImigrante.trim()) {
      setFormError("Informe o nome do imigrante representado.");
      return;
    }
    if ([emailRepresentante, emailImigrante].some((e) => e.trim() && !emailValido(e))) {
      setFormError("Informe um e-mail válido ou deixe o campo em branco.");
      return;
    }
    if (!assinatura) {
      setFormError("O representante precisa assinar a declaração.");
      return;
    }

    setSaving(true);
    try {
      const editado = await salvar({
        nome_representante: nomeRepresentante.trim(),
        documento_representante: documentoRepresentante.trim() || null,
        tipo_documento_representante: tipoDocumentoRepresentante || null,
        email_representante: emailRepresentante.trim() || null,
        nome_imigrante: nomeImigrante.trim(),
        documento_imigrante: documentoImigrante.trim() || null,
        tipo_documento_imigrante: tipoDocumentoImigrante || null,
        email_imigrante: emailImigrante.trim() || null,
        nao_possui_trabalho_remunerado: naoTrabalho,
        nao_possui_renda: naoRenda,
        renda_ate_meio_salario_per_capita: rendaMeioSalario,
        outro_motivo: outroMotivoLegado,
        local_declaracao: localDeclaracao.trim() || null,
        data_declaracao: dataDeclaracao || null,
        assinatura_representante: assinatura || null,
        anexos_novos: await Promise.all(
          anexoFiles.map(async (f) => ({ nome: f.name, conteudo: await lerBase64(f) })),
        ),
        ...(editando && { anexos_mantidos: anexosSalvos.map((a) => a.id) }),
      });
      if (editado) return;
      setSuccess(true);
      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setFormError(
        detail
          ? detail
          : "Confira os dados e tente de novo."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!carregado) {
    return <CarregandoFormulario erro={erroCarga} voltarPara={cancelarPara} />;
  }

  const secoes: InfoSecao[] = [
    { id: "representante", titulo: "Representante legal", icone: "bi-person-badge", completo: !!nomeRepresentante.trim() && (!emailRepresentante.trim() || emailValido(emailRepresentante)) },
    { id: "imigrante", titulo: "Imigrante representado", icone: "bi-globe-americas", completo: !!nomeImigrante.trim() && (!emailImigrante.trim() || emailValido(emailImigrante)) },
    { id: "motivos", titulo: "Motivos", icone: "bi-cash-coin", completo: naoTrabalho || naoRenda || rendaMeioSalario, opcional: true },
    { id: "assinatura", titulo: "Assinatura", icone: "bi-pen", completo: !!assinatura },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <CabecalhoFormulario
          selo="Hipossuficiência"
          icone="bi-file-earmark-person"
          titulo="Declaração de hipossuficiência"
          subtitulo="Para imigrantes representados legalmente"
          editando={idEdicao}
          voltarPara={cancelarPara}
        />

        {success && (
          <Aviso tipo="sucesso" titulo="Declaração de hipossuficiência registrada com sucesso!" onFechar={() => setSuccess(false)} />
        )}

        {formError && (
          <Aviso tipo="erro" titulo="Não foi possível salvar" onFechar={() => setFormError("")}>
            {formError}
          </Aviso>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <LayoutFormulario secoes={secoes}>
          {/* Seção 1 - Representante legal */}
          <Secao id="representante" numero={1} icone="bi-person-badge" titulo="Representante legal" subtitulo="Quem assina a declaração" completo={!!nomeRepresentante.trim() && (!emailRepresentante.trim() || emailValido(emailRepresentante))}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">
                  Nome do representante <span className="font-bold text-erro">*</span>
                </label>
                <input type="text" value={nomeRepresentante} onChange={(e) => setNomeRepresentante(apenasTexto(e.target.value))} placeholder="Nome completo" className={inputCls} />
                {triedSubmit && !nomeRepresentante.trim() && <ErroCampo />}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="tipo_doc_representante" className="text-sm font-semibold text-tinta">Tipo do documento</label>
                <Selecao
                  id="tipo_doc_representante"
                  valor={tipoDocumentoRepresentante}
                  onChange={(v) => { setTipoDocumentoRepresentante(v); setDocumentoRepresentante((d) => documento(d, v)); }}
                  opcoes={OPCOES_DOC}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Número do documento</label>
                <input type="text" value={documentoRepresentante} onChange={(e) => setDocumentoRepresentante(documento(e.target.value, tipoDocumentoRepresentante))} className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">E-mail</label>
                <input type="email" value={emailRepresentante} onChange={(e) => setEmailRepresentante(e.target.value)} className={triedSubmit && emailRepresentante.trim() && !emailValido(emailRepresentante) ? "w-full rounded-lg border border-red-400 bg-red-50 px-3.5 py-2.5 text-sm text-tinta placeholder:text-gray-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200" : inputCls} />
                {triedSubmit && emailRepresentante.trim() && !emailValido(emailRepresentante) && <ErroCampo>Informe um e-mail válido</ErroCampo>}
              </div>
            </div>
          </Secao>

          {/* Seção 2 - Imigrante representado */}
          <Secao id="imigrante" numero={2} icone="bi-globe-americas" titulo="Imigrante representado" subtitulo="Dados do imigrante" completo={!!nomeImigrante.trim() && (!emailImigrante.trim() || emailValido(emailImigrante))}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">
                  Nome do imigrante <span className="font-bold text-erro">*</span>
                </label>
                <input type="text" value={nomeImigrante} onChange={(e) => setNomeImigrante(apenasTexto(e.target.value))} placeholder="Nome completo" className={inputCls} />
                {triedSubmit && !nomeImigrante.trim() && <ErroCampo />}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="tipo_doc_imigrante" className="text-sm font-semibold text-tinta">Tipo do documento</label>
                <Selecao
                  id="tipo_doc_imigrante"
                  valor={tipoDocumentoImigrante}
                  onChange={(v) => { setTipoDocumentoImigrante(v); setDocumentoImigrante((d) => documento(d, v)); }}
                  opcoes={OPCOES_DOC}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Número do documento</label>
                <input type="text" value={documentoImigrante} onChange={(e) => setDocumentoImigrante(documento(e.target.value, tipoDocumentoImigrante))} className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">E-mail</label>
                <input type="email" value={emailImigrante} onChange={(e) => setEmailImigrante(e.target.value)} className={triedSubmit && emailImigrante.trim() && !emailValido(emailImigrante) ? "w-full rounded-lg border border-red-400 bg-red-50 px-3.5 py-2.5 text-sm text-tinta placeholder:text-gray-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200" : inputCls} />
                {triedSubmit && emailImigrante.trim() && !emailValido(emailImigrante) && <ErroCampo>Informe um e-mail válido</ErroCampo>}
              </div>
            </div>
          </Secao>

          {/* Seção 3 - Motivos de hipossuficiência */}
          <Secao id="motivos" numero={3} icone="bi-cash-coin" titulo="Motivos" subtitulo="Justificativa econômica" completo={naoTrabalho || naoRenda || rendaMeioSalario} opcional>
            <CaixaTermo titulo="Declaração">
              <p className="mt-2 first:mt-0">
                Declaro, sob as penas da lei, para fins de aplicação da isenção prevista nos arts. 4º, inciso XII,
                110, parágrafo único, e 113, § 3º, da Lei nº 13.445, de 2017, e art. 312 do Decreto nº 9.199, de 2017,
                que a condição econômica do imigrante ora representado se revela hipossuficiente para arcar com o
                pagamento dos valores das taxas cobradas para obtenção de documentos para regularização migratória e de
                multas aplicadas com base na legislação migratória brasileira.
              </p>
            </CaixaTermo>

            <div className="flex flex-col gap-2">
              <Toggle checked={naoTrabalho} onChange={setNaoTrabalho} label="Não possui trabalho remunerado" />
              <Toggle checked={naoRenda} onChange={setNaoRenda} label="Não possui renda" />
              <Toggle checked={rendaMeioSalario} onChange={setRendaMeioSalario} label="Renda familiar de até meio salário mínimo per capita ou até 3 salários mínimos" />
            </div>
          </Secao>

          {/* Seção 4 - Local, data, assinatura e anexo */}
          <Secao id="assinatura" numero={4} icone="bi-pen" titulo="Assinatura" subtitulo="Finalização da declaração" completo={!!assinatura}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Local da declaração</label>
                <input type="text" value={localDeclaracao} onChange={(e) => setLocalDeclaracao(apenasTexto(e.target.value))} className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Data da declaração</label>
                <input type="date" value={dataDeclaracao} onChange={(e) => setDataDeclaracao(e.target.value)} className={inputCls} />
              </div>

              <div className="sm:col-span-2">
                <CampoAssinatura
                  rotulo="Assinatura do representante"
                  valor={assinatura}
                  onChange={setAssinatura}
                  urlSalva={urlAssinatura}
                  obrigatorio
                  invalido={triedSubmit && !assinatura}
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="anexos" className="text-sm font-semibold text-tinta">
                  Anexo de documentos
                </label>
                <input
                  id="anexos"
                  ref={anexoInput}
                  type="file"
                  multiple
                  accept={ANEXO_TIPOS.join(",")}
                  disabled={totalAnexos >= MAX_ANEXOS}
                  onChange={(e) => escolherAnexos(Array.from(e.target.files ?? []))}
                  className="w-full rounded-lg border border-gray-200 bg-superficie px-3.5 py-2.5 text-sm text-transparent file:mr-3 file:rounded-md file:border-0 file:bg-solido file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-sobre-solido hover:file:bg-solido-2 disabled:opacity-60"
                />
                {anexoErro && <ErroCampo>{anexoErro}</ErroCampo>}
                {totalAnexos > 0 && (
                  <ul className="mt-1 flex flex-col gap-1.5 text-sm text-tinta">
                    {anexosSalvos.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2">
                        <span className="min-w-0 break-words">{a.nome}</span>
                        <button
                          type="button"
                          onClick={() => setAnexosSalvos((atuais) => atuais.filter((x) => x.id !== a.id))}
                          aria-label={`Remover ${a.nome}`}
                          className="shrink-0 cursor-pointer text-xs font-semibold text-erro hover:underline"
                        >
                          Remover
                        </button>
                      </li>
                    ))}
                    {anexoFiles.map((f, i) => (
                      <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2">
                        <span className="min-w-0 break-words">{f.name} (novo)</span>
                        <button
                          type="button"
                          onClick={() => setAnexoFiles((atuais) => atuais.filter((_, x) => x !== i))}
                          aria-label={`Remover ${f.name}`}
                          className="shrink-0 cursor-pointer text-xs font-semibold text-erro hover:underline"
                        >
                          Remover
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-gray-600">
                  {totalAnexos} de {MAX_ANEXOS} documentos. PDF, JPG, PNG ou WebP de até 5 MB cada.
                </p>
              </div>
            </div>
          </Secao>

          <AcoesFormulario
            cancelarPara={cancelarPara}
            salvando={saving}
            rotulo={editando ? "Salvar alterações" : "Salvar declaração"}
            excluir={
              idEdicao && (
                <BotaoExcluir
                  rota="hipossuficiencias"
                  id={idEdicao}
                  nome={`o registro nº ${idEdicao}`}
                  voltarPara="/hipossuficiencias/registros"
                  disabled={saving}
                />
              )
            }
          />
          </LayoutFormulario>
        </form>
      </main>
    </div>
  );
}
