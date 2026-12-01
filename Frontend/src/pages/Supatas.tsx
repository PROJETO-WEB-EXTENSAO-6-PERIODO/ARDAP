import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Aviso, ErroCampo } from "../components/Avisos";
import { BotaoExcluir } from "../components/BotaoExcluir";
import { CampoAssinatura } from "../components/CampoAssinatura";
import { CarregandoFormulario } from "../components/CarregandoFormulario";
import { Header } from "../components/Header";
import { SeletorAnimal, type AnimalResumo, type AnimalVinculado } from "../components/SeletorAnimal";
import { useEdicao, type DadosRegistro } from "../hooks/useEdicao";
import { hojeISO } from "../services/datas";
import { apenasTexto } from "../services/campos";
import { AcoesFormulario } from "../components/Botoes";
import { CabecalhoFormulario, CaixaTermo, LayoutFormulario, OpcoesCartao, Secao, inputCls, type InfoSecao } from "../components/Formulario";

const SITUACOES = [
  { value: "acidentado", label: "Acidentado", icon: "bi-emoji-angry" },
  { value: "doente", label: "Doente", icon: "bi-heart-pulse" },
  { value: "castracao", label: "Castração", icon: "bi-scissors" },
];


export function Supatas() {
  const orgaoSolicitante =
    "SUPATAS – Superintendência de Proteção e Bem-Estar Animal";
  const [responsavel, setResponsavel] = useState("");
  const [dataEncaminhamento, setDataEncaminhamento] = useState("");

  const [especie, setEspecie] = useState("");
  const [sexo, setSexo] = useState("");
  // registros antigos com "outro": o texto e mantido ao editar, sem campo na tela
  const [legado, setLegado] = useState({ situacao_animal_outros_desc: null as string | null });
  const [animal, setAnimal] = useState<AnimalResumo | null>(null);
  const [nomeAnimal, setNomeAnimal] = useState("");
  const [situacao, setSituacao] = useState("");
  const [localRecolhimento, setLocalRecolhimento] = useState("");
  const [nomeResgatista, setNomeResgatista] = useState("");

  const [relatorio, setRelatorio] = useState("");

  const [cpfResponsavel, setCpfResponsavel] = useState("");
  const [assinaturaSupatas, setAssinaturaSupatas] = useState("");
  const [urlAssinaturaSupatas, setUrlAssinaturaSupatas] = useState<string | null>(null);

  const [recebidoPor, setRecebidoPor] = useState("");
  const [dataRecebimento, setDataRecebimento] = useState("");
  const [assinaturaArdap, setAssinaturaArdap] = useState("");
  const [urlAssinaturaArdap, setUrlAssinaturaArdap] = useState<string | null>(null);

  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem("ardap_user");
    if (user) {
      try {
        const u = JSON.parse(user);
        setRecebidoPor(
          `${u.firstName ?? u.email} - ${u.role === "admin" ? "Admin" : "Funcionário"}`
        );
      } catch {
        setRecebidoPor("Colaborador ARDAP");
      }
    }
    const hoje = hojeISO();
    setDataEncaminhamento(hoje);
    setDataRecebimento(hoje);
  }, []);

  function vincularAnimal(a: AnimalVinculado | null) {
    setAnimal(a);
    setNomeAnimal(a?.nome ?? "");
    setEspecie(a && ["cao", "gato"].includes(a.especie) ? a.especie : "");
    setSexo(a?.sexo ?? "");
  }

  function resetForm() {
    setAnimal(null);
    setResponsavel("");
    setDataEncaminhamento(hojeISO());
    setEspecie("");
    setSexo("");
    setNomeAnimal("");
    setSituacao("");
    setLegado({ situacao_animal_outros_desc: null });
    setLocalRecolhimento("");
    setNomeResgatista("");
    setRelatorio("");
    setCpfResponsavel("");
    setAssinaturaSupatas("");
    setUrlAssinaturaSupatas(null);
    setAssinaturaArdap("");
    setUrlAssinaturaArdap(null);
    setDataRecebimento(hojeISO());
    setTriedSubmit(false);
    setFormError("");
  }

  function maskCPF(v: string) {
    let n = v.replace(/\D/g, "");
    if (n.length > 11) n = n.slice(0, 11);
    n = n.replace(/(\d{3})(\d)/, "$1.$2");
    n = n.replace(/(\d{3})(\d)/, "$1.$2");
    n = n.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    return n;
  }

  function preencher(d: DadosRegistro) {
    setAnimal(d.animal);
    setResponsavel(d.nome_responsavel_encaminhamento ?? "");
    setDataEncaminhamento(d.data_encaminhamento ?? "");
    setEspecie(d.especie ?? "");
    setSexo(d.sexo ?? "");
    setNomeAnimal(d.nome_animal ?? "");
    setSituacao(d.situacao_animal ?? "");
    setLegado({ situacao_animal_outros_desc: d.situacao_animal_outros_desc ?? null });
    setLocalRecolhimento(d.local_recolhimento ?? "");
    setNomeResgatista(d.nome_resgatista ?? "");
    setRelatorio(d.relatorio ?? "");
    setRecebidoPor(d.recebido_por ?? "");
    setDataRecebimento(d.data_recebimento ?? "");
    setCpfResponsavel(d.cpf_responsavel_supatas ?? "");
    setAssinaturaSupatas(d.assinatura_responsavel_supatas ?? "");
    setUrlAssinaturaSupatas(d.assinatura_responsavel_supatas_url ?? null);
    setAssinaturaArdap(d.assinatura_recebimento_ardap ?? "");
    setUrlAssinaturaArdap(d.assinatura_recebimento_ardap_url ?? null);
  }

  const { idEdicao, editando, carregado, erroCarga, salvar, cancelarPara } = useEdicao(
    "supatas",
    preencher,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSuccess(false);
    setTriedSubmit(true);

    if (!responsavel.trim()) {
      setFormError("Informe o nome do responsável pelo encaminhamento.");
      return;
    }
    if (!dataEncaminhamento) {
      setFormError("Informe a data do encaminhamento.");
      return;
    }
    if (!especie) {
      setFormError("Informe a espécie do animal.");
      return;
    }
    if (!sexo) {
      setFormError("Informe o sexo do animal.");
      return;
    }
    if (!situacao) {
      setFormError("Informe a situação do animal.");
      return;
    }
    if (!localRecolhimento.trim()) {
      setFormError("Informe o local onde o animal foi recolhido.");
      return;
    }
    if (!cpfResponsavel.replace(/\D/g, "")) {
      setFormError("Informe o CPF do responsável SUPATAS.");
      return;
    }
    if (!assinaturaSupatas) {
      setFormError("O servidor SUPATAS precisa assinar.");
      return;
    }

    setSaving(true);
    try {
      const editado = await salvar({
        animal_id: animal?.id ?? null,
        orgao_solicitante: orgaoSolicitante,
        nome_responsavel_encaminhamento: responsavel.trim(),
        data_encaminhamento: dataEncaminhamento,
        especie: especie,
        sexo: sexo,
        nome_animal: nomeAnimal.trim() || null,
        situacao_animal: situacao,
        situacao_animal_outros_desc: situacao === "outros" ? legado.situacao_animal_outros_desc : null,
        local_recolhimento: localRecolhimento.trim() || null,
        nome_resgatista: nomeResgatista.trim() || null,
        relatorio: relatorio.trim() || null,
        recebido_por: recebidoPor.trim() || null,
        data_recebimento: dataRecebimento || null,
        cpf_responsavel_supatas: cpfResponsavel.replace(/\D/g, "")
          ? cpfResponsavel.trim()
          : null,
        assinatura_responsavel_supatas: assinaturaSupatas || null,
        assinatura_recebimento_ardap: assinaturaArdap || null,
      });
      if (editado) return;
      setSuccess(true);
      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      const detalhe = isAxiosError(e) ? e.response?.data?.detail : null;
      setFormError(
        typeof detalhe === "string"
          ? detalhe
          : "Confira os dados e tente de novo.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!carregado) {
    return <CarregandoFormulario erro={erroCarga} voltarPara={cancelarPara} />;
  }

  const secoes: InfoSecao[] = [
    { id: "orgao", titulo: "Encaminhamento", icone: "bi-bank", completo: !!responsavel.trim() && !!dataEncaminhamento },
    { id: "animal", titulo: "Animal", icone: "bi-heart", completo: !!especie && !!sexo && !!situacao && !!localRecolhimento.trim() },
    { id: "declaracao", titulo: "Declaração", icone: "bi-file-earmark-text", completo: !!relatorio.trim(), opcional: true },
    { id: "assinatura-supatas", titulo: "Assinatura SUPATAS", icone: "bi-pen", completo: !!cpfResponsavel.replace(/\D/g, "") && !!assinaturaSupatas },
    { id: "recebimento", titulo: "Recebimento ARDAP", icone: "bi-box-arrow-in-down", completo: !!assinaturaArdap, opcional: true },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />

      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <CabecalhoFormulario
          selo="SUPATAS"
          icone="bi-truck"
          titulo="Encaminhamento SUPATAS"
          subtitulo="Recebimento de animal resgatado pela SUPATAS"
          editando={idEdicao}
          voltarPara={cancelarPara}
        />

        {success && (
          <Aviso tipo="sucesso" titulo="Solicitação SUPATAS registrada com sucesso!" onFechar={() => setSuccess(false)}>
            Os dados foram salvos no sistema.
          </Aviso>
        )}

        {formError && (
          <Aviso tipo="erro" titulo="Não foi possível salvar" onFechar={() => setFormError("")}>
            {formError}
          </Aviso>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <LayoutFormulario secoes={secoes}>
          <SeletorAnimal animal={animal} onChange={vincularAnimal} />

          {/* Seção 1 – Dados do Órgão Solicitante */}
          <Secao id="orgao" numero={1} icone="bi-bank" titulo="Encaminhamento" subtitulo="Encaminhamento municipal" completo={!!responsavel.trim() && !!dataEncaminhamento}>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  className="text-sm font-semibold text-tinta"
                  htmlFor="orgao_origem"
                >
                  Órgão de Origem
                </label>
                <span className="text-xs text-gray-500">
                  Preenchimento Fixo
                </span>
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#f8f9ff] text-tinta shadow-inner">
                <i className="bi bi-bank text-[#FFD900] text-[20px]"></i>
                <input
                  id="orgao_origem"
                  type="text"
                  value={orgaoSolicitante}
                  readOnly
                  className="bg-transparent border-0 font-body-md text-tinta w-full outline-none cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    className="text-sm font-semibold text-tinta"
                    htmlFor="responsavel_enc"
                  >
                    Nome do responsável pelo encaminhamento{" "}
                    <span className="font-bold text-erro">*</span>
                  </label>
                </div>
                <input
                  id="responsavel_enc"
                  type="text"
                  value={responsavel}
                  onChange={(e) => setResponsavel(apenasTexto(e.target.value))}
                  placeholder="Ex: Carlos Eduardo Silva"
                  className={inputCls}
                />
                {triedSubmit && !responsavel.trim() && (
                  <ErroCampo />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    className="text-sm font-semibold text-tinta"
                    htmlFor="data_encaminhamento"
                  >
                    Data do encaminhamento{" "}
                    <span className="font-bold text-erro">*</span>
                  </label>
                </div>
                <input
                  id="data_encaminhamento"
                  type="date"
                  value={dataEncaminhamento}
                  onChange={(e) => setDataEncaminhamento(e.target.value)}
                  className={inputCls}
                />
                {triedSubmit && !dataEncaminhamento && (
                  <ErroCampo />
                )}
              </div>
            </div>
          </Secao>

          {/* Seção 2 – Dados do Animal Encaminhado */}
          <Secao id="animal" numero={2} icone="bi-heart" titulo="Animal" subtitulo="Espécie, sexo, nome, situação e local de recolhimento" completo={!!especie && !!sexo && !!situacao && !!localRecolhimento.trim()}>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-tinta">
                  Espécie <span className="font-bold text-erro">*</span>
                </label>
                <OpcoesCartao
                  nome="especie"
                  colunas={2}
                  valor={especie as "cao" | "gato" | ""}
                  onChange={setEspecie}
                  invalido={triedSubmit && !especie}
                  opcoes={[
                    { valor: "cao", rotulo: "Cão", icone: "bi-heart" },
                    { valor: "gato", rotulo: "Gato", icone: "bi-heart-fill" },
                  ]}
                />
                {triedSubmit && !especie && (
                  <ErroCampo />
                )}
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-tinta">
                  Sexo <span className="font-bold text-erro">*</span>
                </label>
                <OpcoesCartao
                  nome="sexo"
                  colunas={2}
                  valor={sexo as "macho" | "femea" | ""}
                  onChange={setSexo}
                  invalido={triedSubmit && !sexo}
                  opcoes={[
                    { valor: "macho", rotulo: "Macho", icone: "bi-gender-male" },
                    { valor: "femea", rotulo: "Fêmea", icone: "bi-gender-female" },
                  ]}
                />
                {triedSubmit && !sexo && (
                  <ErroCampo />
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-tinta">
                  Nome do animal
                </label>
                <span className="text-xs text-gray-500">(opcional)</span>
              </div>
              <input
                type="text"
                value={nomeAnimal}
                onChange={(e) => setNomeAnimal(apenasTexto(e.target.value))}
                placeholder="Ex: Caramelo (ou deixe em branco se sem nome)"
                className={inputCls}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-tinta">
                Situação do animal <span className="font-bold text-erro">*</span>
              </label>
              <OpcoesCartao
                nome="situacao"
                valor={situacao}
                onChange={setSituacao}
                invalido={triedSubmit && !situacao}
                opcoes={SITUACOES.map((o) => ({ valor: o.value, rotulo: o.label, icone: o.icon }))}
              />
              {triedSubmit && !situacao && (
                <ErroCampo />
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-tinta">
                    Local onde foi recolhido{" "}
                    <span className="font-bold text-erro">*</span>
                  </label>
                </div>
                <input
                  type="text"
                  value={localRecolhimento}
                  onChange={(e) => setLocalRecolhimento(e.target.value)}
                  placeholder="Ex: Av. Apolônio Sales, Centro - próximo à praça"
                  className={inputCls}
                />
                {triedSubmit && !localRecolhimento.trim() && (
                  <ErroCampo />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-tinta">
                    Nome da pessoa que fez o resgate
                  </label>
                  <span className="text-xs text-gray-500">(opcional)</span>
                </div>
                <input
                  type="text"
                  value={nomeResgatista}
                  onChange={(e) => setNomeResgatista(apenasTexto(e.target.value))}
                  placeholder="Nome do cidadão ou voluntário que realizou o resgate"
                  className={inputCls}
                />
              </div>
            </div>
          </Secao>

          {/* Seção 3 – Declaração de Responsabilidade */}
          <Secao id="declaracao" numero={3} icone="bi-file-earmark-text" titulo="Declaração" subtitulo="Termo oficial de custódia e encaminhamento" completo={!!relatorio.trim()} opcional>
            <CaixaTermo titulo="Termo oficial de custódia e encaminhamento">
              <p className="mt-2 first:mt-0">
                Declaro, para os devidos fins, que este animal foi encaminhado
                pela SUPATAS à ONG ARDAP para atendimento veterinário. Estou
                ciente de que: A ONG ARDAP atua de forma voluntária e limitada
                às suas capacidades físicas, humanas e financeiras, inclusive
                sem insumos para consultas e cirurgias. Esse animal permanece
                sob responsabilidade da SUPATAS / Prefeitura, inclusive quanto
                ao destino após atendimento (adoção, devolução, eutanásia
                legalmente justificada, etc.). A não retirada do animal dentro
                do prazo informado poderá comprometer a capacidade de
                atendimento da ARDAP, sem que isso configure acúmulo, má
                gestão ou negligência da ONG. A presente ficha poderá ser
                utilizada para fins de prestação de contas, auditoria ou ações
                judiciais pertinentes.
              </p>
            </CaixaTermo>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-tinta">
                Relatório / Observações Clínicas Iniciais
              </label>
              <textarea
                rows={4}
                value={relatorio}
                onChange={(e) => setRelatorio(e.target.value)}
                placeholder="Descreva aqui o parecer inicial, condições visíveis do animal no ato da entrega e observações pertinentes..."
                className={inputCls}
              />
            </div>
          </Secao>

          {/* Seção 4 – Assinatura do Responsável (SUPATAS) */}
          <Secao id="assinatura-supatas" numero={4} icone="bi-pen" titulo="Assinatura SUPATAS" subtitulo="Órgão emissor" completo={!!cpfResponsavel.replace(/\D/g, "") && !!assinaturaSupatas}>
            <div className="flex flex-col gap-1.5 max-w-sm">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-tinta">
                  CPF do responsável{" "}
                  <span className="font-bold text-erro">*</span>
                </label>
              </div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={cpfResponsavel}
                  onChange={(e) =>
                    setCpfResponsavel(maskCPF(e.target.value))
                  }
                  maxLength={14}
                  placeholder="000.000.000-00"
                  className={inputCls}
                />
              </div>
              {triedSubmit && !cpfResponsavel.replace(/\D/g, "") && (
                <ErroCampo />
              )}
            </div>

            <CampoAssinatura
              rotulo="Assinatura do Servidor SUPATAS"
              valor={assinaturaSupatas}
              onChange={setAssinaturaSupatas}
              urlSalva={urlAssinaturaSupatas}
              obrigatorio
              invalido={triedSubmit && !assinaturaSupatas}
            />
          </Secao>

          {/* Seção 5 – Assinatura de Recebimento (ARDAP) */}
          <Secao id="recebimento" numero={5} icone="bi-box-arrow-in-down" titulo="Recebimento ARDAP" subtitulo="Colaborador conectado" completo={!!assinaturaArdap} opcional>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-tinta">
                    Recebido por (ARDAP)
                  </label>
                  <span className="text-xs text-gray-500">
                    Usuário Ativo
                  </span>
                </div>
                <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#f8f9ff] text-tinta shadow-inner">
                  <i className="bi bi-badge text-[#FFD900] text-[20px]"></i>
                  <input
                    type="text"
                    value={recebidoPor}
                    readOnly
                    className="bg-transparent border-0 font-body-md text-tinta outline-none cursor-not-allowed truncate"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-tinta">
                    Data e Hora de Recebimento
                  </label>
                  <span className="text-xs text-gray-500">
                    Automático
                  </span>
                </div>
                <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#f8f9ff] text-tinta shadow-inner">
                  <i className="bi bi-schedule text-[#FFD900] text-[20px]"></i>
                  <input
                    type="text"
                    value={dataRecebimento}
                    readOnly
                    className="bg-transparent border-0 font-body-md text-tinta outline-none cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            <CampoAssinatura
              rotulo="Assinatura do Recebedor ARDAP"
              valor={assinaturaArdap}
              onChange={setAssinaturaArdap}
              urlSalva={urlAssinaturaArdap}
              obrigatorio
              funcionario
            />
          </Secao>

          <AcoesFormulario
            cancelarPara={cancelarPara}
            salvando={saving}
            rotulo={editando ? "Salvar alterações" : "Salvar solicitação"}
            excluir={
              idEdicao && (
                <BotaoExcluir
                  rota="supatas"
                  id={idEdicao}
                  nome={`o registro nº ${idEdicao}`}
                  voltarPara="/supatas/registros"
                  disabled={saving}
                />
              )
            }
          />
          </LayoutFormulario>
        </form>
      </main>

      <footer className="mt-auto w-full border-t bg-superficie">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 md:flex-row md:px-8">
          <div className="flex flex-col items-center gap-1 text-center md:flex-row md:text-left">
            <span className="text-xs font-bold">
              ARDAP • Paulo Afonso/BA
            </span>
            <span className="text-xs text-gray-500">
              © 2026 Associação Recanto dos Animais em Perigo (ARDAP). Acesso
              restrito e monitorado a colaboradores autorizados.
            </span>
          </div>
          <nav className="flex items-center gap-4 text-xs text-gray-500">
            <span className="transition-colors hover:text-ouro">
              Políticas de Segurança
            </span>
            <span className="text-gray-300">•</span>
            <span className="transition-colors hover:text-ouro">
              Manual do Voluntário
            </span>
          </nav>
        </div>
      </footer>
    </div>
  );
}
