# DOCUMENTO DE ESTUDO COMPLETO — PROJETO ARDAP

**ARDAP** — Sistema de Gestão da Associação Recanto dos Animais em Perigo  
**Curso:** Bacharelado em Sistemas de Informação, 6º período — UNIRIOS  
**Disciplina:** Projeto de Extensão / Banco de Dados  
**Público da apresentação:** Professores e banca avaliadora  
**Tempo máximo de apresentação:** 12 minutos (com penalidade por tempo excedente)

---

## SUMÁRIO

1. [Ideia Geral do Projeto](#1-ideia-geral-do-projeto)
2. [Público-Alvo e Problema Resolvido](#2-público-alvo-e-problema-resolvido)
3. [Arquitetura e Camadas](#3-arquitetura-e-camadas)
   - 3.1. Camada de Apresentação (Frontend)
   - 3.2. Camada de Aplicação (API)
   - 3.3. Camada de Dados (Banco de Dados)
   - 3.4. Camada de Armazenamento de Arquivos
   - 3.5. Camada de Inteligência Artificial
   - 3.6. Como as camadas se comunicam (fluxo de requisição)
4. [Tecnologias Utilizadas](#4-tecnologias-utilizadas)
5. [Estrutura de Pastas do Repositório](#5-estrutura-de-pastas-do-repositório)
6. [Funcionalidades Principais](#6-funcionalidades-principais)
7. [Funcionalidades Diferenciais](#7-funcionalidades-diferenciais)
8. [Regras de Negócio](#8-regras-de-negócio)
9. [Banco de Dados — Tabelas e Relacionamentos](#9-banco-de-dados---tabelas-e-relacionamentos)
10. [Fluxos Detalhados](#10-fluxos-detalhados)
    - 10.1. Fluxo de Login (com explicação de código)
    - 10.2. Fluxo de Cadastro de Animal
    - 10.3. Fluxo de Previsão de Adoção (IA)
    - 10.4. Fluxo de Geração de Relatório (PDF/Excel)
11. [Explicação de Códigos Importantes](#11-explicação-de-códigos-importantes)
    - 11.1. Backend/app/main.py
    - 11.2. Backend/app/core/database.py
    - 11.3. Backend/app/core/config.py
    - 11.4. Backend/app/routers/auth.py
    - 11.5. Backend/app/core/security.py
    - 11.6. Backend/app/routers/animais.py
    - 11.7. Backend/app/routers/ia.py
    - 11.8. Backend/app/ia/traducao.py
    - 11.9. Backend/app/core/armazenamento.py
    - 11.10. Backend/app/routers/relatorios.py
    - 11.11. Frontend/src/services/api.ts
    - 11.12. Frontend/src/context/AuthContext.tsx
    - 11.13. Frontend/src/App.tsx
12. [Parte de Produção](#12-parte-de-produção)
    - 12.1. Infraestrutura utilizada
    - 12.2. Problemas resolvidos
    - 12.3. CI/CD e deploy
13. [Roteiro para Apresentação de 12 Minutos](#13-roteiro-para-apresentação-de-12-minutos)
14. [Perguntas e Respostas Prováveis](#14-perguntas-e-respostas-prováveis)
15. [Checklist Final Antes da Apresentação](#15-checklist-final-antes-da-apresentação)

---

## 1. IDEIA GERAL DO PROJETO

O **ARDAP** (Associação Recanto dos Animais em Perigo) é um sistema web desenvolvido para digitalizar e centralizar a gestão de uma ONG de resgate animal localizada em Paulo Afonso/BA. Antes do sistema, a ONG utilizava formulários de papel para controlar tudo: cadastro de animais, resgates (SUPATAS), adoções, castrações, cirurgias, eutanásias e declarações de hipossuficiência. Não havia histórico por animal, não havia controle de acesso por usuário e o relatório mensal para a prefeitura era feito à mão.

O projeto substitui o papel por uma aplicação web usada pela equipe interna da ONG, com as seguintes funcionalidades centrais:

- Cadastro completo de animais com foto
- Registro de resgates e encaminhamentos (SUPATAS)
- Termos de adoção, castração, cirurgia e eutanásia
- Declarações de hipossuficiência econômica com anexos
- Relatórios de prestação de contas (PDF e Excel)
- Recurso de Inteligência Artificial que prioriza a divulgação de animais para adoção
- Cadastro e controle de usuários (admin e funcionário)

O sistema é um **Projeto Integrador** do curso de Sistemas de Informação da UNIRIOS e foi desenvolvido por uma equipe de cinco alunos.

---

## 2. PÚBLICO-ALVO E PROBLEMA RESOLVIDO

### 2.1. Público-alvo

O público-alvo é a **equipe interna da ONG ARDAP** em Paulo Afonso/BA, composta por:

- **Funcionários:** responsáveis pelo cadastro diário de animais, preenchimento de formulários, resgates, adoções, castrações, cirurgias e eutanásias.
- **Administradores:** responsáveis por gerenciar usuários, acessar relatórios gerais e supervisionar o sistema.

O usuário final não é o adotante (não há portal público de adoção), mas sim os funcionários da ONG que operam o sistema internamente.

### 2.2. Problema resolvido

Antes do sistema, a ONG enfrentava:

| Problema | Consequência |
|----------|--------------|
| Formulários em papel | Dificuldade de busca, deterioração física, falta de backup |
| Sem histórico por animal | Não se sabia quantas vezes um animal foi resgatado, adotado ou castrado |
| Sem controle de acesso | Qualquer pessoa podia alterar ou excluir registros |
| Relatório mensal à mão | Trabalho manual, propenso a erros, demorado |
| Escolha de divulgação por intuição | Animais com perfil menos procurado (idosos, doentes, de rua) ficavam meses sem visibilidade |
| Sem centralização | Informações espalhadas em papéis diferentes |

**Como o projeto auxilia:**

- Centraliza todos os dados em um banco relacional (MySQL/TiDB)
- Mantém histórico completo de cada animal (cadastro, SUPATAS, adoção, castração, cirurgia, eutanásia)
- Controla quem cadastrou e quem alterou cada registro (auditoria)
- Gera relatórios automáticos em PDF e Excel para a prefeitura
- Usa IA para ordenar animais por chance de adoção em 30 dias, direcionando a divulgação para quem mais precisa

---

## 3. ARQUITETURA E CAMADAS

O projeto segue uma arquitetura **cliente-servidor em camadas**, com separação clara entre interface, lógica de negócio, dados e armazenamento de arquivos.

### 3.1. Camada de Apresentação (Frontend)

- **Tecnologia:** React 19 + TypeScript + Tailwind CSS 4 + Vite
- **Endereço de desenvolvimento:** `http://localhost:5173`
- **Produção:** Cloudflare Workers

**Responsabilidades:**
- Renderizar telas (Login, Home, Animais, SUPATAS, Adoções, etc.)
- Capturar input do usuário (formulários, busca, filtros)
- Enviar requisições HTTP (REST) para a API via Axios
- Armazenar token JWT no `localStorage` para sessão
- Exibir dados retornados pela API (tabelas, cards, gráficos, relatórios)

**Principais pastas:**
- `src/pages/` — cada tela do sistema (Home, Animais, Login, Relatórios, etc.)
- `src/components/` — componentes reutilizáveis (cards, modais, seletor de animal, autoria, etc.)
- `src/services/` — camada de acesso à API (api.ts, ia.ts, registros.ts, adocoes.ts, etc.)
- `src/context/` — gerenciamento de sessão de usuário (AuthContext)
- `src/hooks/` — lógica compartilhada (useEdicao)

### 3.2. Camada de Aplicação (API)

- **Tecnologia:** Python 3.13 + FastAPI + SQLAlchemy + Pydantic
- **Endereço de desenvolvimento:** `http://localhost:8000`
- **Produção:** Render

**Responsabilidades:**
- Expor endpoints REST para o frontend consumir
- Autenticar usuários (login JWT)
- Validar dados de entrada (schemas Pydantic)
- Executar regras de negócio (ex: não permitir adoção de animal já adotado)
- Interagir com o banco de dados via SQLAlchemy (ORM)
- Carregar e utilizar o modelo de IA (carregado uma vez na memória ao iniciar)
- Gerenciar upload/download de fotos e anexos
- Gerar relatórios em PDF e Excel

**Principais pastas:**
- `app/main.py` — ponto de entrada da API, configuração de CORS, inclusão de routers
- `app/core/` — configuração, banco, segurança, regras de vínculo, exclusão, armazenamento, miniaturas
- `app/routers/` — cada módulo tem seu router (animais, adocao, castracao, cirurgia, eutanasia, hipossuficiencia, supatas, users, auth, relatorios, ia, arquivos, contagens)
- `app/models/` — classes ORM espelhando as tabelas do banco
- `app/schemas/` — modelos Pydantic para validação de entrada/saída
- `app/ia/` — uso do modelo de IA (traducao.py, modelo.py)
- `app/scripts/` — scripts utilitários (criar_admin, backup, restaurar, gerar_miniaturas)
- `app/seeders/` — população de dados fictícios para teste

### 3.3. Camada de Dados (Banco de Dados)

- **Desenvolvimento:** MySQL 8 (local)
- **Produção:** TiDB Cloud (compatível com MySQL)

**Responsabilidades:**
- Armazenar todos os dados de forma estruturada e relacional
- Garantir integridade referencial via `FOREIGN KEY`
- Garantir unicidade (ex: e-mail de usuário único)
- Armazenar metadados de fotos e anexos (apenas chaves, não os arquivos binários)

**Tabelas principais:**
- `users` — usuários do sistema
- `animais` — cadastro de animais
- `supatas_intake` — registros de resgate/entrada
- `termo_adocao` — termos de adoção
- `castracao` — termos de castração
- `cirurgia` — termos de cirurgia
- `eutanasia` — termos de eutanásia
- `hipossuficiencia` — declarações de hipossuficiência
- `hipossuficiencia_anexos` — anexos das declarações

### 3.4. Camada de Armazenamento de Arquivos

- **Desenvolvimento:** pasta local `Backend/uploads`
- **Produção:** Cloudflare R2 (bucket privado S3)

**Responsabilidades:**
- Armazenar fotos de animais e anexos de declarações
- Gerar versões reduzidas em WebP (mini 320px, media 1024px)
- Criar URLs assinadas temporárias para download direto pelo navegador (sem passar pela API)
- Validar tipo de arquivo pelo conteúdo (não pelo nome)
- Limitar tamanho a 5 MB

### 3.5. Camada de Inteligência Artificial

- **Tecnologia:** Python 3.13 + scikit-learn + pandas + joblib
- **Modelo:** Gradient Boosting (`HistGradientBoostingClassifier`)
- **Arquivo:** `ai-model/models/modelo.joblib`

**Responsabilidades:**
- Estimar a probabilidade de um animal ser adotado em até 30 dias
- Calcular faixa (baixa < 0,40, média 0,40–0,60, alta ≥ 0,60)
- Explicar a previsão mostrando os fatores que mais pesaram (idade, castração, origem, saúde, raça, cor)
- Ser carregado uma vez na memória ao iniciar a API
- Responder 503 com mensagem clara se o modelo estiver ausente

### 3.6. Como as camadas se comunicam (fluxo de requisição)

O fluxo padrão de qualquer ação no sistema é:

```
Usuário (navegador)
     │
     │ 1. Preenche formulário / clica em botão
     ▼
Frontend (React)
     │
     │ 2. Requisição HTTP (REST/JSON) com token JWT no header Authorization
     ▼
API (FastAPI)
     │
     │ 3. Valida token, valida dados (Pydantic), executa regra de negócio
     ▼
Banco (MySQL/TiDB)
     │
     │ 4. INSERT / SELECT / UPDATE / DELETE
     ▼
Resposta JSON para o Frontend
     │
     ▼
Frontend atualiza a tela
```

**Exemplo concreto — cadastro de animal:**

1. Usuário preenche o formulário de cadastro de animal no React.
2. O React envia `POST /animais` com JSON contendo nome, espécie, sexo, idade, etc., mais a foto em Base64.
3. A API valida o token do usuário, valida os campos, salva o animal no banco (`db.add(animal)`, `db.commit()`), grava a foto no armazenamento (local ou R2), gera versões WebP e retorna o objeto `AnimalOut` com IDs e URLs de foto.
4. O React exibe o animal na listagem com a miniatura.

---

## 4. TECNOLOGIAS UTILIZADAS

| Camada | Tecnologia | Versão | Uso |
|--------|------------|--------|-----|
| Frontend | React | 19 | Interface de usuário |
| Frontend | TypeScript | 5 | Tipagem estática |
| Frontend | Tailwind CSS | 4 | Estilização utilitária |
| Frontend | Vite | — | Build/dev server |
| Frontend | Axios | — | Requisições HTTP |
| Frontend | React Router DOM | — | Navegação entre telas |
| API | FastAPI | — | Framework web Python |
| API | Python | 3.13 | Linguagem de backend |
| API | SQLAlchemy | — | ORM (mapeamento objeto-relacional) |
| API | Pydantic | — | Validação de dados |
| API | PyJWT | — | Tokens de autenticação |
| API | bcrypt | — | Hash de senhas |
| Banco | MySQL | 8 | Banco de dados relacional |
| Banco (prod) | TiDB Cloud | — | Banco MySQL compatível na nuvem |
| Arquivos | Cloudflare R2 | — | Armazenamento de objetos S3 (produção) |
| Arquivos | boto3 | — | Cliente S3/Python |
| IA | scikit-learn | 1.9 | Treino e inferência do modelo |
| IA | pandas | — | Manipulação de dados tabulares |
| IA | joblib | — | Serialização do modelo |
| IA | Austin Animal Center | — | Base pública de dados de treino (EUA) |
| Testes | pytest | — | Testes automatizados |
| Testes | TestClient (FastAPI) | — | Cliente de teste da API |
| Build/Deploy | GitHub Actions | — | CI/CD |
| Hospedagem (site) | Cloudflare Workers | — | Frontend em produção |
| Hospedagem (API) | Render | — | API em produção |

---

## 5. ESTRUTURA DE PASTAS DO REPOSITÓRIO

```
ARDAP/
├── Backend/
│   ├── app/
│   │   ├── core/           # configuração, banco, segurança, regras, armazenamento
│   │   ├── ia/             # uso do modelo de IA (tradução, predição)
│   │   ├── models/         # tabelas SQLAlchemy (espelho do banco)
│   │   ├── schemas/        # formatos Pydantic (entrada/saída)
│   │   ├── routers/        # rotas da API (um por módulo)
│   │   ├── scripts/        # administrador, backup, restauração, miniaturas
│   │   ├── seeders/        # dados fictícios para teste
│   │   └── main.py         # ponto de entrada da API
│   ├── db/                 # scripts SQL (schemas e alters)
│   ├── tests/              # testes automatizados (IA, fotos, health)
│   ├── uploads/            # fotos locais (desenvolvimento)
│   ├── .env                # variáveis de ambiente (local, não versionado)
│   ├── .env.example        # exemplo de variáveis
│   ├── requirements.txt    # dependências Python
│   └── .python-version     # versão do Python
├── Frontend/
│   └── src/
│       ├── components/     # componentes reutilizáveis
│       ├── context/        # sessão do usuário (AuthContext)
│       ├── hooks/          # lógica compartilhada (useEdicao)
│       ├── pages/          # telas
│       ├── services/       # acesso à API e formatação
│       ├── App.tsx         # rotas da aplicação
│       └── main.tsx        # ponto de entrada React
├── ai-model/
│   ├── models/             # modelo treinado (.joblib)
│   ├── notebooks/          | análise e treino passo a passo
│   ├── relatorios/         # métricas, figuras, relatórios
│   ├── scripts/            # download, treino e avaliação
│   └── README.md
├── datasets/               # instruções e amostra dos dados
├── docs/                   | documentação, relatório PDF, capturas de tela
├── tests/                  | evidências de testes
├── requirements.txt        # dependências Python (raiz)
├── .env.example            # exemplo de variáveis (raiz)
├── .gitignore
├── LICENSE
└── README.md
```

---

## 6. FUNCIONALIDADES PRINCIPAIS

O sistema cobre todos os módulos descritos no README:

| Módulo | O que faz |
|--------|-----------|
| **Início** | Painel com indicadores, evolução mensal e gráficos de todos os módulos |
| **Animais** | Cadastro com foto, busca, filtros e ficha completa |
| **SUPATAS** | Registro de resgates e encaminhamentos |
| **Adoções** | Questionário e termo de adoção |
| **Castrações** | Termos de castração e lista de animais já castrados |
| **Cirurgias** | Termos de procedimentos cirúrgicos |
| **Eutanásias** | Termo de consentimento |
| **Hipossuficiência** | Declaração com documentos anexados (PDF ou imagem) |
| **Relatórios** | Prestação de contas por período, em PDF e Excel |
| **Divulgação (IA)** | Chance de adoção em 30 dias por animal e lista de prioridade de divulgação |
| **Usuários** | Cadastro e permissões (somente administradores) |

---

## 7. FUNCIONALIDADES DIFERENCIAIS

Além do CRUD básico, o projeto entrega diferenciais técnicos importantes:

### 7.1. Integração com IA (Machine Learning)

O sistema estima a chance de adoção em até 30 dias para cada animal disponível. Isso aparece em três lugares:

- **Tela de Divulgação (`/ia/prioridade`):** animais ordenados da menor para a maior chance, com alerta para quem tem chance baixa há mais de 30 dias.
- **Perfil do animal (`/animais/:id`):** cartão "Chance de adoção em 30 dias" com faixa, pontuação, dias no abrigo e fatores que mais pesaram.
- **Sobre o modelo (`/ia/sobre`):** explicação do que a IA faz, dados usados, métricas, limites e simulador.

O modelo foi treinado com a base pública **Austin Animal Center** (EUA) e traduzido para o vocabulário do ARDAP.

### 7.2. Geração de Documentos (PDF e Excel)

O módulo de Relatórios gera:

- **PDF:** relatório de atividades formatado, com totais, gráficos de barras, donuts, evolução mensal, bairros atendidos e observações. Não exibe dados pessoais (somente totais).
- **Excel:** planilha com abas (Resumo, Evolução mensal, Bairros, Detalhes por atividade), formatada com negrito, cores e larguras de coluna ajustadas.

Regras de privacidade: bairros e cidades com menos de 3 registros são somados ("Outras cidades" / "Demais") para não identificar pessoas.

### 7.3. Otimização de Fotos

- Fotos enviadas são validadas pelo conteúdo (JPG, PNG, WebP), não pelo nome.
- São geradas duas versões reduzidas em **WebP**: mini (320px) para listas/cards e media (1024px) para o perfil.
- Respeita a rotação EXIF do celular (fotos tiradas na posição correta).
- Links assinados temporários (1 hora, reaproveitados por 30 minutos para cache do navegador).
- Em desenvolvimento, as fotos ficam em `Backend/uploads` e são servidas por rota `/arquivos/` assinada com HMAC-SHA256.
- Em produção, vão direto para o bucket Cloudflare R2.

### 7.4. Segurança de Acesso

- Senhas armazenadas com **bcrypt** (nunca em texto puro).
- Sessão por token **JWT** que dura 8 horas.
- Limite de **10 tentativas de login por e-mail a cada 15 minutos** (prevenção contra força bruta).
- Hash falso para e-mails inexistentes (tempo de resposta igual, não revela se o e-mail existe).
- CORS restrito (apenas `localhost:5173` em desenvolvimento, apenas HTTPS em produção).
- Em produção, a API não inicia sem TLS no banco, CORS em HTTPS, R2 e `SECRET_KEY`.

### 7.5. Auditoria e Autoria

Cada registro grava:
- `funcionario_id`: quem cadastrou
- `alterado_por_id`: quem alterou por último
- `created_at` e `updated_at`: datas de criação e atualização automáticas

Usuários com registros em seu nome **não podem ser excluídos**, preservando a autoria.

---

## 8. REGRAS DE NEGÓCIO

O sistema impõe as seguintes regras (muitas delas validadas tanto no banco quanto na aplicação):

1. **Animal eutanasiado não pode ser vinculado a novos formulários** e sai da listagem de animais, ficando apenas na de eutanásias.
2. **Animal já adotado não pode ser vinculado a outra adoção.**
3. **Salvar um termo de castração marca o animal como castrado** no cadastro.
4. **Cada registro mostra quem cadastrou e quem alterou por último.**
5. **Excluir um animal exclui também os formulários dele**; excluir um formulário mantém o animal cadastrado.
6. **Usuários com registros em seu nome não podem ser excluídos**, o que preserva a autoria.
7. **Relatórios trazem apenas totais, sem dados pessoais.** Bairros e cidades com menos de 3 registros são somados.
8. **O modelo de IA não sugere ações causais** (ex: "castre para aumentar a chance"), apenas mostra associações aprendidas nos dados.
9. **A pontuação da IA não é calibrada como porcentagem exata**; a interface mostra faixa e taxa real histórica.
10. **Senha mínima de 12 caracteres** para cadastro de usuários.

---

## 9. BANCO DE DADOS — TABELAS E RELACIONAMENTOS

O banco possui **9 tabelas** principais. Abaixo, a estrutura e os relacionamentos.

### 9.1. Tabela `users`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INT PK | Identificador do usuário |
| first_name | VARCHAR(100) | Nome |
| second_name | VARCHAR(100) | Sobrenome |
| email | VARCHAR(150) UNIQUE | E-mail de login |
| password | VARCHAR(255) | Hash bcrypt da senha |
| role | ENUM('admin','funcionario') | Papel do usuário |
| funcionario_id | INT FK → users(id) | Quem cadastrou este usuário |
| alterado_por_id | INT FK → users(id) | Quem alterou por último |
| created_at | DATETIME | Data de criação |
| updated_at | DATETIME | Data de última alteração |

### 9.2. Tabela `animais`

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INT PK | Identificador do animal |
| nome | VARCHAR(100) | Nome do animal |
| especie | VARCHAR(50) | Espécie (cao, gato, outro) |
| raca | VARCHAR(100) | Raça |
| sexo | ENUM('macho','femea') | Sexo |
| idade_estimada | INT | Idade estimada em anos |
| porte | ENUM('pequeno','medio','grande') | Porte |
| cor_pelo | VARCHAR(100) | Cor da pelagem |
| peso | DECIMAL(5,2) | Peso em kg |
| castrado | BOOLEAN | Se está castrado |
| vermifugado | BOOLEAN | Se está vermifugado |
| vacinado | BOOLEAN | Se está vacinado |
| temperamento | ENUM(...) | Temperamento |
| medicacao_necessaria | BOOLEAN | Se precisa de medicação |
| medicacao_desc | TEXT | Descrição da medicação |
| origem_resgate | VARCHAR(255) | Onde foi resgatado |
| observacoes | TEXT | Observações |
| foto_path | VARCHAR(255) | Chave da foto no armazenamento |
| funcionario_id | INT FK → users(id) | Quem cadastrou |
| alterado_por_id | INT FK → users(id) | Quem alterou por último |
| created_at | DATETIME | Data de criação |
| updated_at | DATETIME | Data de atualização |

### 9.3. Tabela `supatas_intake`

Registro de entrada/resgate. Vinculado a `animais` via `animal_id`.

### 9.4. Tabela `termo_adocao`

Termo/questionário de adoção. Vinculado a `animais` via `animal_id`.

### 9.5. Tabela `castracao`

Termo de castração. Vinculado a `animais` via `animal_id`.

### 9.6. Tabela `cirurgia`

Termo de cirurgia. Vinculado a `animais` via `animal_id`.

### 9.7. Tabela `eutanasia`

Termo de eutanásia. Vinculado a `animais` via `animal_id`.

### 9.8. Tabela `hipossuficiencia`

Declaração de hipossuficiência econômica. Não tem animal obrigatório.

### 9.9. Tabela `hipossuficiencia_anexos`

Anexos (PDF/documentos) de declarações. Vinculado a `hipossuficiencia` via `hipossuficiencia_id`.

### 9.10. Relacionamentos (Cardinalidade)

Todos os relacionamentos são **1:N** (um para muitos):

- **users 1:N animais** — um funcionário cadastra vários animais.
- **users :N todos os formulários** — cada registro tem quem cadastrou e quem alterou por último.
- **animais 1:N supatas_intake** — um animal pode ter vários registros de entrada.
- **animais 1:N termo_adocao / castracao / cirurgia / eutanasia** — um animal pode ter vários termos.
- **hipossuficiencia 1:N hipossuficiencia_anexos** — uma declaração pode ter vários anexos (cascade delete).

**Não há N:N direto** no banco (não existem tabelas de junção puro para muitos-para-muitos).

---

## 10. FLUXOS DETALHADOS

### 10.1. Fluxo de Login

**Telas:** `/login`  
**Endpoint:** `POST /auth/login`  
**Código relevante:** `Backend/app/routers/auth.py`

```python
@router.post("/auth/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    if not registrar_tentativa(data.email):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Muitas tentativas de login. Aguarde 15 minutos e tente novamente.",
        )
    user = db.scalar(select(User).where(User.email == data.email))
    senha_ok = verify_password(
        data.password, user.password if user else _HASH_FALSO
    )
    if user is None or not senha_ok:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "E-mail ou senha invalidos"
        )
    limpar(data.email)
    return TokenOut(access_token=create_access_token(user.id))
```

**Passo a passo:**

1. O frontend envia e-mail e senha via `POST /auth/login`.
2. A API verifica se o e-mail excedeu o limite de tentativas (10 por 15 minutos). Se excedeu, retorna 429.
3. Busca o usuário pelo e-mail no banco.
4. Compara a senha digitada com o hash bcrypt armazenado.
   - Se o e-mail não existir, usa um **hash falso** (`_HASH_FALSO`) para que o tempo de resposta seja igual e não revele quais e-mails estão cadastrados.
5. Se a senha estiver correta, limpa o contador de tentativas e gera um **JWT** contendo o `sub` (ID do usuário) e data de expiração (8 horas).
6. O frontend recebe o token, grava em `localStorage` ("ardap_token") e busca os dados do usuário em `GET /users/me`.
7. Nas requisições subsequentes, o interceptador do Axios (`api.ts`) adiciona `Authorization: Bearer <token>` automaticamente.

### 10.2. Fluxo de Cadastro de Animal

**Tela:** `/animais`  
**Endpoint:** `POST /animais`  
**Código relevante:** `Backend/app/routers/animais.py` (`create_animal`)

```python
@router.post("/animais", response_model=AnimalOut, status_code=status.HTTP_201_CREATED)
def create_animal(data: AnimalIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    foto_path = _salvar_foto(data.foto)
    animal = Animal(
        nome=data.nome or None,
        especie=data.especie,
        raca=data.raca,
        sexo=data.sexo,
        idade_estimada=data.idade_estimada,
        porte=data.porte,
        cor_pelo=data.cor_pelo,
        peso=data.peso,
        castrado=data.castrado,
        vermifugado=data.vermifugado,
        vacinado=data.vacinado,
        temperamento=data.temperamento or "desconhecido",
        medicacao_necessaria=data.medicacao_necessaria,
        medicacao_desc=data.medicacao_desc,
        origem_resgate=data.origem_resgate,
        observacoes=data.observacoes,
        foto_path=foto_path,
        funcionario_id=user.id,
    )
    try:
        db.add(animal)
        db.commit()
    except Exception:
        armazenamento.apagar_foto(foto_path)  # se falhar no banco, apaga a foto órfã
        raise
    db.refresh(animal)
    return _to_out(animal)
```

**Passo a passo:**

1. O frontend envia os dados do animal e a foto (em Base64) via `POST /animais`.
2. A API valida o token do usuário logado.
3. Salva a foto no armazenamento (gera chave UUID, versões WebP mini e media).
4. Cria o objeto `Animal` com `funcionario_id` = ID do usuário logado.
5. Adiciona ao banco e faz `commit`.
6. Se o `commit` falhar (ex: erro de banco), apaga a foto gravada para não deixar arquivo órfão.
7. Retorna os dados do animal criado, incluindo URLs de foto assinadas.

### 10.3. Fluxo de Previsão de Adoção (IA)

**Tela:** `/animais/:id` e `/ia/prioridade`  
**Endpoint:** `POST /ia/adocao/{animal_id}`  
**Código relevante:** `Backend/app/routers/ia.py` e `Backend/app/ia/modelo.py`

**Passo a passo:**

1. O frontend solicita a previsão para um animal específico.
2. A API verifica se o animal existe; se não, retorna 404.
3. Verifica se o animal foi eutanasiado (`animal_eutanasiado()`) → 409.
4. Verifica se o animal foi adotado (`animal_adotado()`) → 409.
5. Busca o registro SUPATAS mais recente do animal (se houver) para pegar `situacao_animal` e `data_recebimento`.
6. Constrói um `EntradaAnimal` com os campos do cadastro + SUPATAS.
7. Chama `traducao.features(entrada)` para converter os campos do ARDAP para o vocabulário do Austin Animal Center (ex: "cao" → "Dog", "rua" → "Stray", "acidentado" → "Injured").
8. Chama `modelo.explicar(features)` que:
   - Carrega o modelo (joblib) uma vez na memória.
   - Calcula a probabilidade base do animal.
   - Para cada grupo de fatores (idade, castração, origem, saúde, raça, cor), substitui pelo valor de um animal de referência e mede quanto a probabilidade muda.
   - Retorna os fatores com impacto ≥ 2 pontos percentuais, ordenados por magnitude.
9. Retorna a previsão com probabilidade, faixa, fatores, dias no abrigo e se está em "atenção" (baixa chance + mais de 30 dias).

### 10.4. Fluxo de Geração de Relatório (PDF/Excel)

**Tela:** `/relatorios`  
**Endpoint:** `GET /relatorios/atividades` e `GET /relatorios/atividades/excel`  
**Código relevante:** `Backend/app/routers/relatorio_atividades.py` e `Backend/app/core/relatorio_atividades.py`

**Passo a passo:**

1. O frontend seleciona período (mês, trimestre, ano ou datas customizadas) e módulos desejados.
2. A API valida: data inicial antes da final, período máximo de 5 anos, ano entre 2000 e 2100.
3. Chama `gerar(db, inicio, fim, escolhidos, emitido_por)` que:
   - Para cada módulo escolhido, conta total no período e no período anterior (para comparação).
   - Para cada tabela do módulo (espécie, sexo, porte, etc.), agrupa dados no período.
   - Aplica proteção de privacidade: bairros/cidades com menos de 3 registros são somados.
   - Retorna um dicionário com todos os dados agregados (apenas totais, sem nomes/CPFs/endereços).
4. O endpoint `/atividades` retorna o JSON para visualização na tela.
5. O endpoint `/atividades/excel` gera um arquivo `.xlsx` com openpyxl, com abas formatadas, e retorna como download.

---

## 11. EXPLICAÇÃO DE CÓDIGOS IMPORTANTES

### 11.1. `Backend/app/main.py`

É o ponto de entrada da API. Configura o aplicativo FastAPI, middlewares, lifespan (carrega o modelo de IA ao iniciar) e inclui todos os routers.

```python
app = FastAPI(
    title="ARDAP API",
    version="0.1.0",
    docs_url=None if settings.em_producao else "/docs",
    redoc_url=None if settings.em_producao else "/redoc",
    openapi_url=None if settings.em_producao else "/openapi.json",
    lifespan=lifespan,
)
```

- Em produção, desativa a documentação automática (`/docs`, `/redoc`, `/openapi.json`) por segurança.
- O `lifespan` carrega o modelo de IA ao iniciar e opcionalmente gera miniaturas de fotos antigas em segundo plano.

### 11.2. `Backend/app/core/database.py`

Cria a engine SQLAlchemy conectada ao MySQL.

```python
url = URL.create(
    "mysql+pymysql",
    username=settings.DB_USER,
    password=settings.DB_PASSWORD,
    host=settings.DB_HOST,
    port=settings.DB_PORT,
    database=settings.DB_NAME,
    query={"charset": "utf8mb4"},
)
connect_args = {"init_command": "SET time_zone = '-03:00'"}
engine = create_engine(url, connect_args=connect_args, pool_pre_ping=True, pool_recycle=240)
```

- `init_command` define o fuso horário de Brasília (-03:00) para todas as conexões.
- `pool_pre_ping` e `pool_recycle` evitam problemas com conexões ociosas encerradas por bancos na nuvem.

### 11.3. `Backend/app/core/config.py`

Classe `Settings` baseada em Pydantic `BaseSettings`. Lê variáveis de ambiente do arquivo `.env`.

```python
SECRET_KEY: str = Field(min_length=32)
```

- Obriga a `SECRET_KEY` a ter pelo menos 32 caracteres (segurança do JWT).
- Validador `_validar` garante que, em produção, `DB_SSL` seja true e `CORS_ORIGINS` use apenas HTTPS.

### 11.4. `Backend/app/routers/auth.py`

Rota de login e geração de JWT. (Explicado detalhadamente no fluxo 10.1.)

### 11.5. `Backend/app/core/security.py`

Funções de hash e token:

```python
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def create_access_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    return jwt.encode(
        {"sub": str(user_id), "exp": expire},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
```

### 11.6. `Backend/app/routers/animais.py`

CRUD de animais. Mostra a separação entre validação, persistência e armazenamento de fotos.

### 11.7. `Backend/app/routers/ia.py`

Rotas `/ia/adocao/{id}`, `/ia/adocao/simular`, `/ia/prioridade`, `/ia/modelo`.

### 11.8. `Backend/app/ia/traducao.py`

Converte campos do ARDAP para o vocabulário do Austin Animal Center:

```python
ESPECIES = {"cao": "Dog", "gato": "Cat"}
CONDICOES = {"acidentado": "Injured", "doente": "Sick"}
```

Exemplo: "Marrom tigrado" (gato) → "Brown Tabby"; "Entregue pelo tutor" → "Owner Surrender".

### 11.9. `Backend/app/core/armazenamento.py`

Gerencia upload, validação de imagem, geração de versões WebP, URLs assinadas e exclusão de arquivos.

```python
VARIANTES = {"mini": 320, "media": 1024}
QUALIDADE_WEBP = 80
MAX_BYTES = 5 * 1024 * 1024
```

### 11.10. `Backend/app/routers/relatorios.py`

Endpoint `/relatorios/resumo` que agrega todos os dados do banco para o painel de relatórios.

### 11.11. `Frontend/src/services/api.ts`

Instância do Axios com interceptadores:

- **Request:** adiciona `Authorization: Bearer <token>` se houver token no `localStorage`.
- **Response:** se receber 401 e não for a rota de login, dispara evento `ardap:sessao-expirada` para deslogar o usuário.

### 11.12. `Frontend/src/context/AuthContext.tsx`

Gerencia a sessão do usuário. Ao logar, salva token e dados do usuário no `localStorage`. Escuta o evento de sessão expirada para deslogar automaticamente.

### 11.13. `Frontend/src/App.tsx`

Define todas as rotas da aplicação React, protegendo-as com `ProtectedRoute`. Rotas de admin (`/usuarios`) exigem `role="admin"`.

---

## 12. PARTE DE PRODUÇÃO

### 12.1. Infraestrutura utilizada

| Serviço | Papel |
|---------|-------|
| Cloudflare Workers | Site (Frontend) |
| Render | API (Backend) |
| TiDB Cloud | Banco de dados (MySQL compatível) |
| Cloudflare R2 | Fotos e documentos (bucket privado) |
| GitHub Actions | Backup diário do banco e dos arquivos |

### 12.2. Problemas resolvidos

| Problema | Solução |
|----------|---------|
| Conexão com banco na nuvem | TLS obrigatório (`DB_SSL=true`), pool de conexões com `pool_recycle` |
| CORS em produção | Apenas origens HTTPS aceitas |
| Arquivos grandes | R2 para armazenamento, URLs assinadas para download direto |
| Backup automático | GitHub Actions roda script `backup.py` diariamente |
| Fotos antigas sem miniatura | Script `gerar_miniaturas.py` gera versões faltantes em segundo plano |
| Modelo de IA ausente | API sobe normalmente, rotas `/ia` respondem 503 com mensagem clara |
| Limite de tentativas de login | Contador em memória com janela de 15 minutos e máximo de 10 tentativas |

### 12.3. CI/CD e Deploy

- **Merge na `main`** dispara o GitHub Actions.
- O site é publicado no **Cloudflare Workers**.
- A API é publicada no **Render**.
- Mudanças no banco são aplicadas manualmente com os scripts de `Backend/db`.
- Backup diário do banco e dos arquivos via GitHub Actions.

---

## 13. ROTEIRO PARA APRESENTAÇÃO DE 12 MINUTOS

Como há **penalidade por tempo excedente**, é fundamental cronometrar. Abaixo um roteiro sugerido com alocação de tempo:

| Tempo | Seção | O que mostrar/falar |
|-------|-------|---------------------|
| 0:00–1:00 | **Ideia geral + Equipe** | Quem somos, o que o ARDAP faz, problema do papel → digitalização |
| 1:00–2:00 | **Público-alvo + Problema** | Equipe da ONG, dificuldades antes (sem histórico, sem controle, relatório manual) |
| 2:00–3:30 | **Funcionalidades principais** | Navegação rápida pelo sistema: Animais, SUPATAS, Adoções, Castrações, Cirurgias, Eutanásias, Hipossuficiência, Relatórios, Divulgação, Usuários |
| 3:30–5:00 | **Funcionalidades diferenciais** | IA (chance de adoção, prioridade, simulador), relatórios PDF/Excel, fotos WebP com links assinados, segurança (JWT, bcrypt, limite de login) |
| 5:00–7:00 | **Arquitetura + Banco** | Mostrar diagrama ER no MySQL Workbench, explicar camadas (Frontend → API → MySQL), tabelas e relacionamentos 1:N |
| 7:00–8:30 | **Cenário 1 — Persistência** | Cadastrar animal, mostrar no banco, fechar/reabrir, mostrar que ainda está lá |
| 8:30–10:00 | **Cenário 2 + 3 — Validação e Consistência** | Campo obrigatório vazio / e-mail duplicado (validação); tentativa de segunda adoção no mesmo animal bloqueada (integridade referencial) |
| 10:00–11:00 | **Cenário 4 — Exclusão segura** | Excluir animal com SUPATAS, mostrar que ambos somem do banco (cascade) |
| 11:00–12:00 | **Encerramento + Produção** | Resumo, onde está hospedado (Cloudflare, Render, TiDB, R2), agradecimentos |

**Dicas de apresentação:**

- Tenha o **banco já populado** com o seeder antes de começar (`python -m app.seeders.todos`).
- Tenha a **API e o frontend já subindo** para não perder tempo instalando dependências durante a apresentação.
- Abra o **MySQL Workbench** já conectado ao banco `ardap`.
- Use **Alt+Tab** para alternar rapidamente entre navegador e Workbench.
- Se houver erro de conexão, tenha prints prontos do banco e do sistema como plano B.
- Fale alto e claro, olhe para a banca, não apenas para a tela.
- Se sobrar tempo, mencione rapidamente a parte de IA ou produção; caso contrário, encerre pontualmente aos 12 minutos.

---

## 14. PERGUNTAS E RESPOSTAS PROVÁVEIS

| Pergunta | Resposta sugerida |
|----------|-------------------|
| Por que MySQL? | É relacional, garante integridade referencial com foreign keys, é ACID, e tem versão compatível na nuvem (TiDB). |
| Como a IA se integra? | A API carrega o modelo joblib uma vez. O frontend envia dados do animal, a API traduz para o vocabulário do Austin Animal Center e retorna probabilidade, faixa e fatores. |
| O que acontece se o modelo de IA faltar? | A API sobe normalmente, mas as rotas `/ia` respondem 503 com mensagem clara. O navegador nunca acessa o modelo diretamente. |
| Como as fotos são armazenadas? | Em desenvolvimento, em `Backend/uploads`. Em produção, no Cloudflare R2. São geradas versões WebP e URLs assinadas temporárias. |
| Como é feita a autenticação? | Login com e-mail e senha, senha com bcrypt, token JWT com 8 horas de expiração, limite de 10 tentativas por 15 minutos. |
| O banco permite excluir usuário com registros? | Não. Usuários com registros em seu nome não podem ser excluídos, preservando a autoria. |
| Os relatórios exibem dados pessoais? | Não. Apenas totais. Bairros/cidades com menos de 3 registros são somados para não identificar ninguém. |

---

## 15. CHECKLIST FINAL ANTES DA APRESENTAÇÃO

- [ ] Banco MySQL rodando e populado (seeders executados)
- [ ] API subindo em `localhost:8000`
- [ ] Frontend subindo em `localhost:5173`
- [ ] MySQL Workbench conectado ao banco `ardap`
- [ ] Diagrama ER gerado e visível
- [ ] Vídeo/teste de áudio do microfone funcionando (se usar OBS)
- [ ] Cronômetro configurado para 12 minutos
- [ ] Plano B (prints/slides) em caso de falha de conexão

---

**Boa apresentação!** Este documento cobre todo o projeto ARDAP do zero ao deploy em produção. Use-o para estudar e se preparar para os 12 minutos. 🐾
