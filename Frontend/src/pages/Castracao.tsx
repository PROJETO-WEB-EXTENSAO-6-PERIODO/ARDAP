import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Aviso, emailValido, ErroCampo } from "../components/Avisos";
import { BotaoExcluir } from "../components/BotaoExcluir";
import { CampoAssinatura } from "../components/CampoAssinatura";
import { CarregandoFormulario } from "../components/CarregandoFormulario";
import { Header } from "../components/Header";
import { SeletorAnimal, rotuloEspecie, type AnimalResumo, type AnimalVinculado } from "../components/SeletorAnimal";
import { useEdicao, type DadosRegistro } from "../hooks/useEdicao";
import { hojeISO } from "../services/datas";
import { apenasTexto } from "../services/campos";
import { AcoesFormulario } from "../components/Botoes";
import { Aceite, CabecalhoFormulario, CaixaTermo, LayoutFormulario, ListaCuidados, OpcoesCartao, Secao, Toggle, inputCls, type InfoSecao } from "../components/Formulario";



function maskCPF(v: string) {
  let n = v.replace(/\D/g, "");
  if (n.length > 11) n = n.slice(0, 11);
  n = n.replace(/(\d{3})(\d)/, "$1.$2");
  n = n.replace(/(\d{3})(\d)/, "$1.$2");
  n = n.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return n;
}

function onlyDigits(v: string, max: number) {
  let n = v.replace(/\D/g, "");
  if (n.length > max) n = n.slice(0, max);
  return n;
}


function maskTelefone(v: string) {
  let n = v.replace(/\D/g, "");
  if (n.length > 11) n = n.slice(0, 11);
  if (n.length > 6) {
    n = "(" + n.slice(0, 2) + ") " + n.slice(2, 7) + "-" + n.slice(7);
  } else if (n.length > 2) {
    n = "(" + n.slice(0, 2) + ") " + n.slice(2);
  } else if (n.length > 0) {
    n = "(" + n;
  }
  return n;
}

export function Castracao() {
  const [proprietario, setProprietario] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [endereco, setEndereco] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [telefones, setTelefones] = useState("");
  const [email, setEmail] = useState("");

  const [animal, setAnimal] = useState<AnimalResumo | null>(null);
  const [nomeAnimal, setNomeAnimal] = useState("");
  const [idadeReal, setIdadeReal] = useState("");
  const [especie, setEspecie] = useState("");
  const [raca, setRaca] = useState("");
  const [pelagem, setPelagem] = useState("");
  const [sexo, setSexo] = useState("");

  const [procedimento, setProcedimento] = useState("");

  const [aceite, setAceite] = useState(false);
  const [assinatura, setAssinatura] = useState("");
  const [urlAssinatura, setUrlAssinatura] = useState<string | null>(null);
  const [temTutor, setTemTutor] = useState(false);
  const [assinaturaTutor, setAssinaturaTutor] = useState("");
  const [urlAssinaturaTutor, setUrlAssinaturaTutor] = useState<string | null>(null);
  const [localAssinatura, setLocalAssinatura] = useState("");
  const [dataAssinatura, setDataAssinatura] = useState("");

  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  useEffect(() => {
    setDataAssinatura(hojeISO());
    setLocalAssinatura("Paulo Afonso");
  }, []);

  function vincularAnimal(a: AnimalVinculado | null) {
    setAnimal(a);
    setNomeAnimal(a?.nome ?? "");
    setIdadeReal(a?.idade_estimada?.toString() ?? "");
    setEspecie(a ? rotuloEspecie(a.especie) : "");
    setRaca(a?.raca ?? "");
    setPelagem(a?.cor_pelo ?? "");
    setSexo(a?.sexo ?? "");
  }

  function resetForm() {
    setAnimal(null);
    setProprietario("");
    setCpfCnpj("");
    setEndereco("");
    setNumero("");
    setComplemento("");
    setBairro("");
    setTelefones("");
    setEmail("");
    setNomeAnimal("");
    setIdadeReal("");
    setEspecie("");
    setRaca("");
    setPelagem("");
    setSexo("");
    setProcedimento("");
    setAceite(false);
    setAssinatura("");
    setUrlAssinatura(null);
    setTemTutor(false);
    setAssinaturaTutor("");
    setUrlAssinaturaTutor(null);
    setDataAssinatura(hojeISO());
    setTriedSubmit(false);
    setFormError("");
  }

  function preencher(d: DadosRegistro) {
    setAnimal(d.animal);
    setProprietario(d.proprietario_responsavel ?? "");
    setCpfCnpj(maskCPF(d.cpf_cnpj ?? ""));
    setEndereco(d.endereco ?? "");
    setNumero(d.numero ?? "");
    setComplemento(d.complemento ?? "");
    setBairro(d.bairro ?? "");
    setTelefones(d.ba_telefones ?? "");
    setEmail(d.email ?? "");
    setNomeAnimal(d.nome_animal ?? "");
    setIdadeReal(d.idade_real ?? "");
    setEspecie(d.especie ?? "");
    setRaca(d.raca ?? "");
    setPelagem(d.pelagem ?? "");
    setSexo(d.sexo ?? "");
    setProcedimento(d.procedimento ?? "");
    setAceite(true);
    setAssinatura(d.assinatura_responsavel ?? "");
    setUrlAssinatura(d.assinatura_responsavel_url ?? null);
    setTemTutor(d.tem_tutor === true);
    setAssinaturaTutor(d.assinatura_tutor ?? "");
    setUrlAssinaturaTutor(d.assinatura_tutor_url ?? null);
    setLocalAssinatura(d.local_assinatura ?? "");
    setDataAssinatura(d.data_assinatura ?? "");
  }

  const { idEdicao, editando, carregado, erroCarga, salvar, cancelarPara } = useEdicao(
    "castracoes",
    preencher,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSuccess(false);
    setTriedSubmit(true);

    if (!proprietario.trim()) {
      setFormError("Informe o nome do proprietário/responsável.");
      return;
    }
    if (email.trim() && !emailValido(email)) {
      setFormError("Informe um e-mail válido ou deixe o campo em branco.");
      return;
    }
    if (!aceite) {
      setFormError("É necessário aceitar o termo de consentimento.");
      return;
    }
    if (!assinatura) {
      setFormError("O responsável precisa assinar o termo.");
      return;
    }
    if (temTutor && !assinaturaTutor) {
      setFormError("O tutor precisa assinar o termo.");
      return;
    }

    setSaving(true);
    try {
      const editado = await salvar({
        animal_id: animal?.id ?? null,
        proprietario_responsavel: proprietario.trim(),
        cpf_cnpj: cpfCnpj.replace(/\D/g, "") || null,
        endereco: endereco.trim() || null,
        numero: numero.trim() || null,
        complemento: complemento.trim() || null,
        bairro: bairro.trim() || null,
        ba_telefones: telefones.trim() || null,
        email: email.trim() || null,
        nome_animal: nomeAnimal.trim() || null,
        idade_real: idadeReal.trim() || null,
        especie: especie.trim() || null,
        raca: raca.trim() || null,
        pelagem: pelagem.trim() || null,
        sexo: sexo || null,
        procedimento: procedimento.trim() || null,
        assinatura_responsavel: assinatura || null,
        tem_tutor: temTutor,
        assinatura_tutor: temTutor ? assinaturaTutor || null : null,
        local_assinatura: localAssinatura.trim() || null,
        data_assinatura: dataAssinatura || null,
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
    { id: "responsavel", titulo: "Responsável", icone: "bi-person", completo: !!proprietario.trim() && (!email.trim() || emailValido(email)) },
    { id: "animal", titulo: "Animal", icone: "bi-heart", completo: !!(animal || nomeAnimal.trim()), opcional: true },
    { id: "autorizacao", titulo: "Autorização e assinatura", icone: "bi-pen", completo: aceite && !!assinatura && (!temTutor || !!assinaturaTutor) },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <CabecalhoFormulario
          selo="Castração"
          icone="bi-scissors"
          titulo="Termo de castração"
          subtitulo="Consentimento e autorização para o procedimento"
          editando={idEdicao}
          voltarPara={cancelarPara}
        />

        {success && (
          <Aviso tipo="sucesso" titulo="Termo de castração registrado com sucesso!" onFechar={() => setSuccess(false)}>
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
          <SeletorAnimal
            animal={animal}
            onChange={vincularAnimal}
            naoCastrados
            exceto={animal?.id?.toString() ?? undefined}
          />

          {/* Seção 1 – Dados do Proprietário/Responsável */}
          <Secao id="responsavel" numero={1} icone="bi-person" titulo="Responsável" subtitulo="Identificação e endereço" completo={!!proprietario.trim() && (!email.trim() || emailValido(email))}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">
                  Nome do proprietário/responsável{" "}
                  <span className="font-bold text-erro">*</span>
                </label>
                <input
                  type="text"
                  value={proprietario}
                  onChange={(e) => setProprietario(apenasTexto(e.target.value))}
                  placeholder="Nome completo"
                  className={inputCls}
                />
                {triedSubmit && !proprietario.trim() && (
                  <ErroCampo />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">CPF/CNPJ</label>
                <input
                  type="text"
                  value={cpfCnpj}
                  onChange={(e) => setCpfCnpj(maskCPF(e.target.value))}
                  placeholder="000.000.000-00"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Telefones</label>
                <input
                  type="text"
                  value={telefones}
                  onChange={(e) => setTelefones(maskTelefone(e.target.value))}
                  placeholder="(75) 99999-9999"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">Endereço</label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, número"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Número</label>
                <input
                  type="text"
                  value={numero}
                  onChange={(e) => setNumero(onlyDigits(e.target.value, 10))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Complemento</label>
                <input
                  type="text"
                  value={complemento}
                  onChange={(e) => setComplemento(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Bairro</label>
                <input
                  type="text"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={triedSubmit && email.trim() && !emailValido(email) ? "w-full rounded-lg border border-red-400 bg-red-50 px-3.5 py-2.5 text-sm text-tinta placeholder:text-gray-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200" : inputCls}
                />
                {triedSubmit && email.trim() && !emailValido(email) && <ErroCampo>Informe um e-mail válido</ErroCampo>}
              </div>
            </div>
          </Secao>

          {/* Seção 2 – Dados do Animal */}
          <Secao id="animal" numero={2} icone="bi-heart" titulo="Animal" subtitulo="Identificação e características" completo={!!(animal || nomeAnimal.trim())} opcional>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Nome do animal</label>
                <input
                  type="text"
                  value={nomeAnimal}
                  onChange={(e) => setNomeAnimal(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Idade (real ou aproximada)</label>
                <input
                  type="text"
                  value={idadeReal}
                  onChange={(e) => setIdadeReal(onlyDigits(e.target.value, 3))}
                  placeholder="Ex: 2"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Espécie</label>
                <input
                  type="text"
                  value={especie}
                  onChange={(e) => setEspecie(apenasTexto(e.target.value))}
                  placeholder="Ex: Cão, Gato"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Raça</label>
                <input
                  type="text"
                  value={raca}
                  onChange={(e) => setRaca(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Pelagem</label>
                <input
                  type="text"
                  value={pelagem}
                  onChange={(e) => setPelagem(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-tinta">Sexo</span>
                <OpcoesCartao
                  nome="sexo_animal"
                  colunas={2}
                  valor={sexo as "macho" | "femea" | ""}
                  onChange={setSexo}
                  opcoes={[
                    { valor: "macho", rotulo: "Macho", icone: "bi-gender-male" },
                    { valor: "femea", rotulo: "Fêmea", icone: "bi-gender-female" },
                  ]}
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">
                  Procedimento cirúrgico{" "}
                  <span className="font-bold text-erro">*</span>
                </label>
                <input
                  type="text"
                  value={procedimento}
                  onChange={(e) => setProcedimento(e.target.value)}
                  placeholder="Ex: Castração, Ovariohisterectomia..."
                  className={inputCls}
                />
                {triedSubmit && !procedimento.trim() && (
                  <ErroCampo />
                )}
              </div>
            </div>
          </Secao>

          {/* Seção 3 – Autorização */}
          <Secao id="autorizacao" numero={3} icone="bi-pen" titulo="Autorização e assinatura" subtitulo="Termo de consentimento" completo={aceite && !!assinatura && (!temTutor || !!assinaturaTutor)}>
            <CaixaTermo titulo="Termo de consentimento e autorização" icone="bi-file-earmark-text">
              <p>
                Declaro estar ciente dos motivos que levam à necessidade de realização do procedimento cirúrgico,
                reconheço que esta é a opção escolhida por mim para o animal acima identificado e autorizo a sua
                realização pelo(a) Médico(a) Veterinário(a). Confirmo que o animal foi trazido e está sob minha
                responsabilidade, não está no cio e está em jejum alimentar de 12 horas e hídrico de 8 horas, pois,
                caso contrário, poderá gerar intercorrências levando o animal ao óbito. Autorizo a aplicação de
                sedativos e/ou anestésicos necessários para o procedimento, declarando que fui informado/a de que
                estes podem apresentar complicações, mesmo quando aplicados com perícia e prudência. Após a saída do
                animal da ARDAP, na qualidade de responsável, tomarei todos os cuidados para evitar complicações ou
                acidentes. Confirmo que li, compreendi e concordo com este Termo de Consentimento. Declaro que me
                foram claramente explicados os possíveis riscos inerentes do procedimento, durante ou após a
                operação, estando o médico veterinário isento de quaisquer responsabilidades decorrentes.
              </p>
            </CaixaTermo>

            <Aceite
              marcado={aceite}
              onChange={setAceite}
              titulo="Li e aceito o termo de consentimento"
              descricao="O responsável confirma que leu e concorda com o termo acima."
              invalido={triedSubmit && !aceite}
            />

            <ListaCuidados
                titulo="Cuidados pós-cirúrgicos"
                itens={[
                  { icone: "bi-shield-plus", texto: "Manter o animal com colar elisabetano ou roupa cirúrgica (vendidos em agropecuárias e pet shops)." },
                  { icone: "bi-droplet", texto: "Limpar com antisséptico clorexidine, 2 vezes ao dia." },
                  { icone: "bi-eye", texto: "Observar a ferida: pontos abertos, muito vermelha ou inchada." },
                  { icone: "bi-calendar-check", texto: "Retirar os pontos após 10 dias ou quando a ferida estiver seca, com o médico veterinário." },
                ]}
              />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <CampoAssinatura
                  rotulo="Assinatura do responsável"
                  valor={assinatura}
                  onChange={setAssinatura}
                  urlSalva={urlAssinatura}
                  obrigatorio
                  invalido={triedSubmit && !assinatura}
                  funcionario
                />
              </div>

              <div className="sm:col-span-2">
                <Toggle checked={temTutor} onChange={setTemTutor} label="O animal tem tutor?" />
              </div>

              {temTutor && (
                <div className="sm:col-span-2">
                  <CampoAssinatura
                    rotulo="Assinatura do tutor"
                    valor={assinaturaTutor}
                    onChange={setAssinaturaTutor}
                    urlSalva={urlAssinaturaTutor}
                    obrigatorio
                    invalido={triedSubmit && !assinaturaTutor}
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Local</label>
                <input
                  type="text"
                  value={localAssinatura}
                  onChange={(e) => setLocalAssinatura(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Data</label>
                <input
                  type="date"
                  value={dataAssinatura}
                  onChange={(e) => setDataAssinatura(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Secao>

          <AcoesFormulario
            cancelarPara={cancelarPara}
            salvando={saving}
            rotulo={editando ? "Salvar alterações" : "Salvar termo de castração"}
            excluir={
              idEdicao && (
                <BotaoExcluir
                  rota="castracoes"
                  id={idEdicao}
                  nome={`o registro nº ${idEdicao}`}
                  voltarPara="/castracoes/registros"
                  descricao="O animal continua cadastrado, mas deixa de constar como castrado se não tiver outro termo."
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
