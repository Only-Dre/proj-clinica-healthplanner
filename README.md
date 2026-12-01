# HealthPlanner — Sistema de Agendamento para Clínica Médica

> Projeto integrador da Unidade Curricular **Aplicações Mobile**, construído ao longo de 16 aulas.

**Squad:** André Luiz Rodrigues Fernandes, Edson Henrique Abreu de Souza, Gustavo dos Santos Oliveira
**Curso:** Superior de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma STADS
**Professor:** Prof. Dr. Maurício Falvo

Documentos relacionados:

- [Manual de uso](docs/MANUAL_DE_USO.md) — para quem usa o app na clínica, sem termos técnicos.
- [Decisões arquiteturais](docs/DECISOES_ARQUITETURAIS.md) — por que o projeto é como é.

---

## Sumário

1. [Visão geral](#visão-geral)
2. [Como rodar](#como-rodar)
3. [Servidores e portas](#servidores-e-portas)
4. [Por que `localhost` não funciona no celular](#por-que-localhost-não-funciona-no-celular)
5. [Credenciais de teste](#credenciais-de-teste)
6. [Variáveis de ambiente](#variáveis-de-ambiente)
7. [Estrutura de pastas](#estrutura-de-pastas)
8. [Camada de serviços](#camada-de-serviços)
9. [Permissões](#permissões)
10. [Testes](#testes)
11. [Build](#build)
12. [Limitações conhecidas](#limitações-conhecidas)

---

## Visão geral

App mobile (React Native + Expo **SDK 58**, React Native 0.88) para a recepção de uma clínica
gerenciar médicos, pacientes e consultas.

| Funcionalidade | Situação |
|---|---|
| Login por e-mail e senha | ✅ |
| Desbloqueio da sessão salva por biometria | ✅ |
| Médicos: listar, pesquisar, cadastrar (com foto pela câmera e endereço pelo CEP), editar, excluir | ✅ |
| Pacientes: listar, pesquisar, cadastrar, editar, excluir | ✅ |
| Consultas: agendar, editar, cancelar | ✅ |
| Lembrete local 1 h antes da consulta | ✅ |
| Distância e tempo a pé até a clínica (GPS) | ✅ |
| Bluetooth, mapa, SMS, push, sincronização em segundo plano, agenda do médico | ❌ não implementado |

## Como rodar

Pré-requisitos: **Node.js 22.13+ ou 24.3+** (exigência do SDK 58), npm, Git e o app **Expo Go
compatível com o SDK 58** no celular. O celular e o computador precisam estar na **mesma rede**.

```bash
git clone https://github.com/Only-Dre/proj-clinica-healthplanner.git
cd proj-clinica-healthplanner/front
npm install
```

Abra **três terminais**, todos na pasta `front`:

```bash
# Terminal 1 — login, médicos e pacientes (porta 3001)
node servidor/auth-api.js
```

```bash
# Terminal 2 — consultas (porta 3000)
npm run mock-api
```

```bash
# Terminal 3 — app (porta 8081)
npx expo start --go --lan
```

Escaneie o QR code com o Expo Go (Android) ou com a câmera (iPhone).

**Se o computador tiver mais de uma placa de rede** (VirtualBox, VPN, Docker), o Expo pode
anunciar o IP errado e o celular não conecta. Force o IP da rede Wi-Fi/cabo:

```bash
# Git Bash / Linux / macOS
REACT_NATIVE_PACKAGER_HOSTNAME=SEU_IP npx expo start --go --lan
```

```powershell
# PowerShell
$env:REACT_NATIVE_PACKAGER_HOSTNAME="SEU_IP"; npx expo start --go --lan
```

Para descobrir o IP: `ipconfig` (Windows) ou `ip addr` (Linux/macOS).

Para rodar no **navegador** em vez do celular: `npx expo start --web` (terminais 1 e 2 continuam
necessários).

### Backend Java (opcional, ainda não usado pelo app)

```bash
cd back
./mvnw spring-boot:run
```

Requer JDK 25. Sobe na porta 8080 com `GET /doctors`, `POST /insertDoctor`, `GET /patients`,
`POST /insertPatient`, tudo em memória.

## Servidores e portas

| Serviço | Comando (em `front/`) | Porta | Para quê |
|---|---|---|---|
| Expo / Metro | `npx expo start --go --lan` | 8081 | Entrega o código do app ao Expo Go e ao navegador |
| API de autenticação e cadastros | `node servidor/auth-api.js` | 3001 | `/login`, `/perfil`, `/medicos`, `/pacientes` (exigem `Authorization: Bearer <token>`, exceto `/login`) |
| json-server | `npm run mock-api` | 3000 | `/consultas`, gravadas em `db_clinica.json` |
| Backend Spring (opcional) | `./mvnw spring-boot:run` (em `back/`) | 8080 | Protótipo da API definitiva; o app ainda não o usa |

Os servidores das portas 3000 e 3001 escutam em `0.0.0.0`, para aceitar conexões vindas do
celular. No Windows, o firewall precisa permitir o Node.js nessas portas (e na 8081); com a
rede marcada como **Pública**, ele bloqueia por padrão.

## Por que `localhost` não funciona no celular

`localhost` (127.0.0.1) significa "esta própria máquina". Rodando no celular, `localhost:3001`
aponta para o **celular**, onde não há servidor nenhum — por isso o app precisa do **IP do
computador na rede** (ex.: `192.168.0.10:3001`).

O app descobre esse IP sozinho: o Expo informa o endereço do computador em
`Constants.expoConfig.hostUri` (ex.: `192.168.0.10:8081`), e `src/config/BaseURL.js` e
`src/services/consultas.js` trocam só a porta. Isso só funciona com o Expo rodando; no APK não
existe `hostUri`, então é preciso definir `EXPO_PUBLIC_API_URL` e `EXPO_PUBLIC_CONSULTAS_URL`
(ver [Variáveis de ambiente](#variáveis-de-ambiente)).

No navegador e no emulador iOS, `localhost` funciona porque app e servidores estão na mesma
máquina. No emulador Android, o computador é `10.0.2.2`.

## Credenciais de teste

Definidas em `front/servidor/auth-api.js` (somente para desenvolvimento):

| Perfil | E-mail | Senha |
|---|---|---|
| Recepção (`recepcao`) | `recepcao@clinica.com` | `clinica123` |
| Médico (`medico`) | `joao@clinica.com` | `medico123` |

Hoje os dois perfis veem as mesmas telas — ver [Limitações conhecidas](#limitações-conhecidas).

## Variáveis de ambiente

Os nomes estão em [`front/.env.example`](front/.env.example). Copie para `front/.env` e
preencha; o `.env` é ignorado pelo Git. Nenhum valor é versionado.

| Nome | Usada em | Obrigatória | Descrição |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | `src/config/BaseURL.js` | No APK, sim. No Expo Go, não. | URL base da API de autenticação/cadastros. Se vazia, usa o IP do Expo na porta 3001. |
| `EXPO_PUBLIC_CONSULTAS_URL` | `src/services/consultas.js` | No APK, sim. No Expo Go, não. | URL base do serviço de consultas. Se vazia, usa o IP do Expo na porta 3000. |
| `EAS_PROJECT_ID` | `app.config.js` | Só para builds EAS | ID do projeto no EAS, gerado por `eas init`. |
| `CHROME_PATH` | `e2e/smoke-web.js` | Não | Caminho do Chrome para o teste e2e (padrão: instalação do Chrome no Windows). |
| `APP_URL` | `e2e/smoke-web.js` | Não | Endereço do app web no teste e2e (padrão: porta 8081 local). |
| `REACT_NATIVE_PACKAGER_HOSTNAME` | Expo CLI | Não | Força o IP anunciado ao Expo Go (ver [Como rodar](#como-rodar)). |

> ⚠️ Variáveis com prefixo `EXPO_PUBLIC_` são copiadas **para dentro do app instalado** e
> podem ser lidas por qualquer pessoa que tenha o APK. Use-as só para endereços, nunca para
> senhas ou chaves.

Hoje o projeto **não usa nenhuma chave secreta** (não há Google Maps, push ou SMS). Quando
houver, ela deve ser cadastrada no EAS e não no `.env.example`:

```bash
eas env:create --name NOME_DA_CHAVE --visibility secret --environment preview --environment production
```

## Estrutura de pastas

```
proj-clinica-healthplanner/
├── README.md                    ← este arquivo
├── docs/
│   ├── MANUAL_DE_USO.md         ← manual para o usuário final
│   └── DECISOES_ARQUITETURAIS.md
├── back/                        ← backend Spring Boot (protótipo, não integrado ao app)
│   └── src/main/java/br/com/healthplanner/back/
│       ├── controller/          ← DoctorController, PatientController
│       └── dto/                 ← DoctorDTO, PatientDTO
└── front/                       ← app Expo
    ├── App.js                   ← navegação (stack): Login → Menu → telas
    ├── app.config.js            ← configuração do Expo (permissões, plugins, versionCode)
    ├── eas.json                 ← perfis de build (preview = APK, production = AAB)
    ├── .env.example             ← nomes das variáveis de ambiente
    ├── db_clinica.json          ← dados do json-server (consultas)
    ├── servidor/auth-api.js     ← API mock de login, médicos e pacientes (Node puro)
    ├── e2e/smoke-web.js         ← teste end-to-end no navegador
    ├── assets/                  ← ícones e imagens
    └── src/
        ├── components/          ← BotaoMenu, MedicoForm, PacienteForm
        ├── config/BaseURL.js    ← resolve a URL da API
        ├── hooks/useStorage.js  ← leitura/gravação local (AsyncStorage / localStorage)
        ├── screens/             ← uma pasta por tela: Login, Menu, Medico, Paciente,
        │                          Consulta, Localizacao, Splash (não usada)
        ├── services/            ← acesso a dados e recursos nativos (tabela abaixo)
        └── utils/alerta.js      ← alerta que funciona no celular e no navegador
```

## Camada de serviços

Telas não chamam `fetch` nem APIs nativas diretamente: passam pelos arquivos de
`front/src/services/`.

| Arquivo | Responsabilidade |
|---|---|
| `api.js` | Toda chamada à API da porta 3001: login, CRUD de médicos e pacientes. Envia o token salvo, aplica timeout de 8 s, converte erros em mensagens em português e, em `401`, apaga o token e sinaliza sessão expirada (`sessaoExpirou`, `irParaLogin`). |
| `consultas.js` | CRUD de consultas no json-server (porta 3000), com timeout de 8 s. |
| `cep.js` | Consulta o ViaCEP (HTTPS) e devolve logradouro, cidade e UF. |
| `localizacao.js` | Pede permissão de localização em primeiro plano e lê a posição atual. |
| `notificacoes.js` | Cria o canal Android, pede permissão, agenda o lembrete 1 h antes da consulta (ou na hora, se faltar menos de 1 h) e cancela lembretes. Não funciona no navegador. |

Apoio fora de `services/`: `config/BaseURL.js` (URL da API), `hooks/useStorage.js`
(armazenamento local com fallback em memória) e `utils/alerta.js` (`Alert` no celular,
`window.alert`/`confirm` no navegador).

## Permissões

Declaradas em `front/app.config.js`. Cada uma tem uso real no código:

| Permissão | Plataforma | Onde é usada | Justificativa | Se o usuário negar |
|---|---|---|---|---|
| Câmera (`CAMERA`, `NSCameraUsageDescription`) | Android/iOS | `MedicoForm.js` | Tirar a foto de perfil do médico | Explica a recusa e oferece os ajustes; a foto é opcional |
| Biometria (`USE_BIOMETRIC`, `USE_FINGERPRINT`, `NSFaceIDUsageDescription`) | Android/iOS | `LoginScreen.js` | Desbloquear a sessão salva. `USE_FINGERPRINT` atende Android 8 e anteriores | Login por e-mail e senha continua disponível |
| Localização aproximada e precisa (`ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `NSLocationWhenInUseUsageDescription`) | Android/iOS | `services/localizacao.js` | Calcular a distância até a clínica, só com o app aberto | Mostra o endereço da clínica e o botão para abrir os ajustes |
| Notificações (`POST_NOTIFICATIONS`) | Android 13+ / iOS | `services/notificacoes.js` | Lembrete de consulta | Consulta é salva sem lembrete, com aviso |
| `RECEIVE_BOOT_COMPLETED`, `VIBRATE` | Android | adicionadas por `expo-notifications` | Reagendar lembretes após reiniciar o aparelho e vibrar ao notificar | — |
| `INTERNET` | Android | todo o app | Falar com a API e com o ViaCEP | — |

Bloqueadas de propósito (bibliotecas adicionam, o app não usa): `READ_EXTERNAL_STORAGE`,
`WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `RECORD_AUDIO`; no iOS, galeria de fotos e
localização "sempre".

## Testes

| Comando | Onde | O que cobre |
|---|---|---|
| `npm run test:e2e` | `front/` | Teste end-to-end no navegador (Chrome real via `playwright-core`): login; cadastro de médico mostra sucesso e volta para a lista; exclusão de médico pede confirmação e remove; erro ao salvar paciente aparece uma única vez (com falha simulada do servidor). |
| `./mvnw test` | `back/` | Apenas `contextLoads`: o contexto Spring sobe. |

Para o e2e, os três servidores de [Como rodar](#como-rodar) precisam estar no ar, com o Expo
rodando para web (`npx expo start --web`). O teste cria e apaga um médico de verdade na API
mock. Capturas de tela das falhas ficam em `front/e2e/resultados/`.

**O que a suíte NÃO cobre:**

- Nada roda em Android ou iOS: câmera, biometria, GPS e notificações só foram testados à mão.
- Telas de consultas, localização, edição de paciente e busca por CEP.
- Sessão expirada (401) e timeout.
- Não há testes unitários nem testes da API Spring além de `contextLoads`.
- Não roda em CI; depende do Chrome instalado na máquina.

## Build

Perfis em [`front/eas.json`](front/eas.json):

| Perfil | Gera | Uso |
|---|---|---|
| `preview` | APK | Instalar direto no celular para testes e apresentação |
| `production` | AAB | Envio ao Google Play |

Primeira vez (na pasta `front`, com uma conta Expo):

```bash
npx eas-cli login
npx eas-cli init          # gera o ID do projeto: guarde-o em EAS_PROJECT_ID
npx eas-cli env:create --name EXPO_PUBLIC_API_URL --value http://IP_DO_NOTEBOOK:3001 --visibility plaintext --environment preview
npx eas-cli env:create --name EXPO_PUBLIC_CONSULTAS_URL --value http://IP_DO_NOTEBOOK:3000 --visibility plaintext --environment preview
npx eas-cli build --profile preview --platform android
```

Versões: `version` (ex.: `1.0.0`) é o número que o usuário vê; `versionCode` (Android) e
`buildNumber` (iOS) são inteiros internos que **precisam aumentar a cada envio** às lojas — o
Google Play recusa um envio com `versionCode` já usado. Ambos ficam em `app.config.js`.

**Situação do build:** nenhum build EAS foi disparado ainda. Quando for, registre aqui:

| Data | Perfil | Resultado | Causa (se falhou) | APK testado em aparelho? |
|---|---|---|---|---|
| — | — | — | — | — |

## Limitações conhecidas

**Segurança e dados**

- A comunicação com a API **usa HTTP, sem criptografia**. O APK libera HTTP de propósito
  (`usesCleartextTraffic` em `app.config.js`) para alcançar os servidores de teste. Isso não
  é aceitável com dados reais de pacientes.
- As senhas de teste ficam em texto puro em `servidor/auth-api.js`, e o token é guardado no
  aparelho sem criptografia (AsyncStorage).
- Médicos, pacientes e sessões ficam **só na memória** do `auth-api.js`: reiniciar o servidor
  apaga cadastros novos e derruba todos os logins (o app mostra "Sessão expirada").
- Não há botão de **sair**, e o token não tem prazo de validade: a sessão só termina quando o
  `auth-api.js` é reiniciado.
- A biometria apenas desbloqueia a sessão salva no aparelho; ela não autentica na API.

**Funcionalidades**

- Perfis `recepcao` e `medico` veem exatamente as mesmas telas; não há controle de acesso.
- Não implementados: Bluetooth, mapa, SMS, push, sincronização em segundo plano, agenda do
  médico, especialidades e horários.
- As coordenadas da clínica são fictícias (centro de São Carlos - SP). A distância é em linha
  reta e o tempo é estimado a pé.
- A foto do médico fica só no aparelho (caminho local); não é enviada para a API.
- Consultas aceitam data e hora digitadas como texto (`AAAA-MM-DD` e `HH:MM`), sem calendário,
  e não há verificação de conflito de horário.
- O backend Spring (`back/`) não está ligado ao app e guarda tudo em memória.

**Ambiente**

- Celular e computador precisam estar na mesma rede, e o firewall precisa liberar as portas
  8081, 3000 e 3001. Redes que isolam aparelhos (comum em Wi-Fi de escola) impedem o uso; o
  contorno é usar o celular como roteador.
- No navegador não há lembretes, câmera nem biometria.
- Os ícones `icon.png` e `adaptive-icon.png` não são quadrados (113×129) e aparecem distorcidos.

**APK × Expo Go**

| | Expo Go | APK (`preview`) |
|---|---|---|
| Endereço da API | Descoberto sozinho pelo IP do Expo | Fixado no build por `EXPO_PUBLIC_*`; trocou o IP do notebook, precisa de novo build |
| Atualização do código | Na hora, ao salvar | Só com novo build |
| Nome e ícone das notificações | Aparecem como "Expo Go" | Aparecem como "HealthPlanner" |
| Permissões | Pedidas em nome do Expo Go | Pedidas em nome do HealthPlanner, com os textos do `app.config.js` |
| Versão do SDK | Precisa ser o Expo Go do SDK 58 | Independe do Expo Go |
| HTTP sem criptografia | Permitido | Permitido só por causa do `usesCleartextTraffic` |

## Equipe e colaboração

Uma branch por assunto, commits no padrão `tipo: descrição` (`feat`, `fix`, `chore`, `docs`) e
Pull Request revisado por outro integrante antes de entrar na `main`.

## Licença

Ainda não definida pela squad.
