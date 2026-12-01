import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Aviso, ErroCampo } from "../components/Avisos";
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



export function Eutanasia() {
  const [animal, setAnimal] = useState<AnimalResumo | null>(null);
  const [nomeAnimal, setNomeAnimal] = useState("");
  const [especie, setEspecie] = useState("");
  const [raca, setRaca] = useState("");
  const [sexo, setSexo] = useState("");
  const [idade, setIdade] = useState("");
  const [pelagem, setPelagem] = useState("");
  const [crmv, setCrmv] = useState("");

  const [nomeResponsavel, setNomeResponsavel] = useState("");
  const [rg, setRg] = useState("");
  const [cpf, setCpf] = useState("");
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [telefoneEmail, setTelefoneEmail] = useState("");

  const [declaracaoAceite, setDeclaracaoAceite] = useState(false);
  const [localDeclaracao, setLocalDeclaracao] = useState("");
  const [dataDeclaracao, setDataDeclaracao] = useState("");
  const [assinatura, setAssinatura] = useState("");
  const [urlAssinatura, setUrlAssinatura] = useState<string | null>(null);
  const [temTutor, setTemTutor] = useState(false);
  const [assinaturaTutor, setAssinaturaTutor] = useState("");
  const [urlAssinaturaTutor, setUrlAssinaturaTutor] = useState<string | null>(null);

  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  useEffect(() => {
    setDataDeclaracao(hojeISO());
    setLocalDeclaracao("Paulo Afonso");
  }, []);

  function vincularAnimal(a: AnimalVinculado | null) {
    setAnimal(a);
    setNomeAnimal(a?.nome ?? "");
    setIdade(a?.idade_estimada?.toString() ?? "");
    setEspecie(a ? rotuloEspecie(a.especie) : "");
    setRaca(a?.raca ?? "");
    setPelagem(a?.cor_pelo ?? "");
    setSexo(a?.sexo ?? "");
  }

  function resetForm() {
    setAnimal(null);
    setNomeAnimal("");
    setEspecie("");
    setRaca("");
    setSexo("");
    setIdade("");
    setPelagem("");
    setCrmv("");
    setNomeResponsavel("");
    setRg("");
    setCpf("");
    setEndereco("");
    setBairro("");
    setCidade("");
    setTelefoneEmail("");
    setDeclaracaoAceite(false);
    setLocalDeclaracao("Paulo Afonso");
    setDataDeclaracao(hojeISO());
    setAssinatura("");
    setUrlAssinatura(null);
    setTemTutor(false);
    setAssinaturaTutor("");
    setUrlAssinaturaTutor(null);
    setTriedSubmit(false);
    setFormError("");
  }

  function preencher(d: DadosRegistro) {
    setAnimal(d.animal);
    setNomeAnimal(d.nome_animal ?? "");
    setEspecie(d.especie ?? "");
    setRaca(d.raca ?? "");
    setSexo(d.sexo ?? "");
    setIdade(d.idade ?? "");
    setPelagem(d.pelagem ?? "");
    setCrmv(d.crmv_veterinario ?? "");
    setNomeResponsavel(d.nome_responsavel ?? "");
    setRg(d.rg ?? "");
    setCpf(maskCPF(d.cpf ?? ""));
    setEndereco(d.endereco ?? "");
    setBairro(d.bairro ?? "");
    setCidade(d.cidade ?? "");
    setTelefoneEmail(d.telefone_email ?? "");
    setDeclaracaoAceite(d.declaracao_aceite === true);
    setLocalDeclaracao(d.local_declaracao ?? "");
    setDataDeclaracao(d.data_declaracao ?? "");
    setAssinatura(d.assinatura_responsavel ?? "");
    setUrlAssinatura(d.assinatura_responsavel_url ?? null);
    setTemTutor(d.tem_tutor === true);
    setAssinaturaTutor(d.assinatura_tutor ?? "");
    setUrlAssinaturaTutor(d.assinatura_tutor_url ?? null);
  }

  const { idEdicao, editando, carregado, erroCarga, salvar, cancelarPara } = useEdicao(
    "eutanasias",
    preencher,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSuccess(false);
    setTriedSubmit(true);

    if (!nomeResponsavel.trim()) {
      setFormError("Informe o nome do responsável pelo animal.");
      return;
    }
    if (!declaracaoAceite) {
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
        nome_animal: nomeAnimal.trim() || null,
        especie: especie.trim() || null,
        raca: raca.trim() || null,
        sexo: sexo || null,
        idade: idade.trim() || null,
        pelagem: pelagem.trim() || null,
        crmv_veterinario: crmv.trim() || null,
        nome_responsavel: nomeResponsavel.trim(),
        rg: rg.trim() || null,
        cpf: cpf.replace(/\D/g, "") || null,
        endereco: endereco.trim() || null,
        bairro: bairro.trim() || null,
        cidade: cidade.trim() || null,
        telefone_email: telefoneEmail.trim() || null,
        declaracao_aceite: declaracaoAceite,
        local_declaracao: localDeclaracao.trim() || null,
        data_declaracao: dataDeclaracao || null,
        assinatura_responsavel: assinatura || null,
        tem_tutor: temTutor,
        assinatura_tutor: temTutor ? assinaturaTutor || null : null,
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
    { id: "animal", titulo: "Animal", icone: "bi-heart", completo: !!(animal || nomeAnimal.trim()), opcional: true },
    { id: "responsavel", titulo: "Responsável", icone: "bi-person", completo: !!nomeResponsavel.trim() },
    { id: "autorizacao", titulo: "Autorização e assinatura", icone: "bi-pen", completo: declaracaoAceite && !!assinatura && (!temTutor || !!assinaturaTutor) },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <CabecalhoFormulario
          selo="Eutanásia"
          icone="bi-shield-plus"
          titulo="Termo de eutanásia"
          subtitulo="Consentimento e autorização do responsável"
          editando={idEdicao}
          voltarPara={cancelarPara}
        />

        {success && (
          <Aviso tipo="sucesso" titulo="Termo de eutanásia registrado com sucesso!" onFechar={() => setSuccess(false)}>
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

          {/* Seção 1 – Dados do Animal */}
          <Secao id="animal" numero={1} icone="bi-heart" titulo="Animal" subtitulo="Identificação do animal" completo={!!(animal || nomeAnimal.trim())} opcional>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Nome do animal</label>
                <input type="text" value={nomeAnimal} onChange={(e) => setNomeAnimal(apenasTexto(e.target.value))} className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Espécie</label>
                <input type="text" value={especie} onChange={(e) => setEspecie(apenasTexto(e.target.value))} placeholder="Ex: Cão, Gato" className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Raça</label>
                <input type="text" value={raca} onChange={(e) => setRaca(apenasTexto(e.target.value))} className={inputCls} />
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

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Idade (real ou aproximada)</label>
                <input type="text" value={idade} onChange={(e) => setIdade(onlyDigits(e.target.value, 3))} placeholder="Ex: 2" className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Pelagem</label>
                <input type="text" value={pelagem} onChange={(e) => setPelagem(apenasTexto(e.target.value))} className={inputCls} />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">CRMV do Médico Veterinário</label>
                <input type="text" value={crmv} onChange={(e) => setCrmv(onlyDigits(e.target.value, 10))} placeholder="Número do CRMV" className={inputCls} />
              </div>
            </div>
          </Secao>

          {/* Seção 2 – Dados do Responsável */}
          <Secao id="responsavel" numero={2} icone="bi-person" titulo="Responsável" subtitulo="Identificação e endereço" completo={!!nomeResponsavel.trim()}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">
                  Nome do responsável <span className="font-bold text-erro">*</span>
                </label>
                <input
                  type="text"
                  value={nomeResponsavel}
                  onChange={(e) => setNomeResponsavel(apenasTexto(e.target.value))}
                  placeholder="Nome completo"
                  className={inputCls}
                />
                {triedSubmit && !nomeResponsavel.trim() && (
                  <ErroCampo />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">RG</label>
                <input
                  type="text"
                  value={rg}
                  onChange={(e) => setRg(onlyDigits(e.target.value, 9))}
                  placeholder="Identidade"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">CPF</label>
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(maskCPF(e.target.value))}
                  placeholder="000.000.000-00"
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
                <label className="text-sm font-semibold text-tinta">Bairro</label>
                <input
                  type="text"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Cidade</label>
                <input
                  type="text"
                  value={cidade}
                  onChange={(e) => setCidade(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-tinta">Telefone/E-mail</label>
                <input
                  type="text"
                  value={telefoneEmail}
                  onChange={(e) => setTelefoneEmail(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Secao>

          {/* Seção 3 – Autorização */}
          <Secao id="autorizacao" numero={3} icone="bi-pen" titulo="Autorização e assinatura" subtitulo="Termo de consentimento" completo={declaracaoAceite && !!assinatura && (!temTutor || !!assinaturaTutor)}>
            <CaixaTermo titulo="Termo de consentimento para eutanásia">
              <p className="mt-2 first:mt-0">
                Declaro estar ciente dos motivos que levam à necessidade de realização da eutanásia, reconheço que
                esta é a opção escolhida por mim para cessar definitivamente o sofrimento e, portanto, autorizo a
                realização da eutanásia do animal acima identificado, a ser realizado pelo(a) Médico(a)
                Veterinário(a). Confirmo que o animal foi trazido e está sob minha responsabilidade, não está no cio
                e está em jejum alimentar de 12 horas e hídrico de 8 horas, pois, caso contrário, poderá gerar
                intercorrências levando o animal ao óbito. Autorizo a aplicação de sedativos e/ou anestésicos
                necessários para o procedimento, declarando que fui informado/a de que estes podem apresentar
                complicações, mesmo quando aplicados com perícia e prudência. Após a saída do animal da ARDAP, na
                qualidade de responsável, tomarei todos os cuidados para evitar complicações ou acidentes. Confirmo
                que li, compreendi e concordo com este Termo de Consentimento. Declaro que me foram claramente
                explicados os possíveis riscos inerentes do procedimento, durante ou após a operação, estando o
                médico veterinário isento de quaisquer responsabilidades decorrentes.
              </p>
            </CaixaTermo>

            <Aceite
              marcado={declaracaoAceite}
              onChange={setDeclaracaoAceite}
              titulo="Li e aceito o termo de consentimento para eutanásia"
              descricao="O responsável confirma que leu e concorda com o termo acima."
              invalido={triedSubmit && !declaracaoAceite}
            />

            <ListaCuidados
              titulo="Depois do procedimento"
              itens={[
                { icone: "bi-chat-heart", texto: "Seguir as orientações do médico veterinário sobre o destino do corpo do animal." },
                { icone: "bi-file-earmark-check", texto: "Providenciar a documentação necessária e as demais providências legais." },
              ]}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  value={localDeclaracao}
                  onChange={(e) => setLocalDeclaracao(apenasTexto(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-tinta">Data</label>
                <input
                  type="date"
                  value={dataDeclaracao}
                  onChange={(e) => setDataDeclaracao(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </Secao>

          <AcoesFormulario
            cancelarPara={cancelarPara}
            salvando={saving}
            rotulo={editando ? "Salvar alterações" : "Salvar termo de eutanásia"}
            excluir={
              idEdicao && (
                <BotaoExcluir
                  rota="eutanasias"
                  id={idEdicao}
                  nome={`o registro nº ${idEdicao}`}
                  voltarPara="/eutanasias/registros"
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
