# Matriz de consolidação (Aula 13)

Um recurso por linha: onde ele está no código, como falha e como o app reage, como é testado
e quem responde por ele. "Responsável" é quem construiu o recurso, conforme o `git blame` e o
commit que criou cada função (`git log -S`), conferidos em 10/12/2026. Quando dois integrantes
escreveram partes do mesmo recurso, os dois aparecem, com a parte de cada um.
A última coluna registra a revisão de 03/12/2026, feita por Edson Henrique com apoio do
Claude (assistente de IA), registrado como `Co-authored-by` nos commits.

| Recurso | Aula | Service / arquivo | Tela | Falha tratada (o que o usuário vê) | Teste | Responsável | Revisão 03/12 |
|---|---|---|---|---|---|---|---|
| CRUD de médicos e pacientes | 03 | `services/api.js` | Médicos, Pacientes | API fora do ar: "Não foi possível conectar ao servidor." + Tentar novamente | e2e (`smoke-web.js`), `CrudControllerTest`, `test:falhas` | Gustavo dos Santos (telas e API); Edson Henrique (servidor mock e ajustes nas telas) | — |
| Login, token e 401 | 04 | `services/api.js`, `services/cofre.js` | Login | 401: apaga o token e volta ao login; timeout de 8 s com mensagem | `AuthControllerTest`, `test:falhas` (401, timeout) | André Luiz (`api.js`, 401 e timeout); Edson Henrique (`cofre.js`) | Token no `expo-secure-store` (DA-15) |
| ViaCEP | 05 | `services/httpExterno.js`, `services/cep.js` | Cadastro de médico | Sem resposta, fora do ar ou CEP inexistente: mensagem embaixo do campo; o resto do formulário continua | `test:falhas` (timeout, 503, sem token, só HTTPS) | André Luiz (`cep.js`); Edson Henrique (`httpExterno.js`) | `httpExterno.js` separado (DA-14) |
| Foto de perfil (câmera) | 06 | `services/camera.js`, `components/FotoPerfil.js` | Cadastros de médico e paciente | Permissão negada: explica e, se bloqueada, oferece abrir os ajustes; a foto é opcional | `test:falhas` (negada, cancelada, quebrada) | Edson Henrique | Câmera passou para service |
| Biometria | 06 | `services/biometria.js` | Login | Sem sensor ou sem digital: o botão não aparece e o motivo é mostrado; cancelar volta para a senha | `test:falhas` (sem sensor, sem digital, cancelada, bloqueada) | Edson Henrique (`biometria.js`); oferta após o primeiro login no PR #43 (André Luiz) | Biometria passou para service |
| Distância até a clínica (GPS) | 06 | `services/localizacao.js` | Localização | Permissão negada ou GPS desligado: endereço continua na tela; oferece ajustes | `test:falhas` (negada, desligado) | André Luiz (`localizacao.js`); Edson Henrique (tela com o mapa) | — |
| Sinais vitais (Bluetooth) | 07 | — | — | **Não implementado** | — | — | Declarado como pendência |
| Lembrete local | 08 | `services/notificacoes.js` | Cadastro e lista de consultas | Permissão negada ou bloqueada: consulta salva sem lembrete, com aviso; caixa "Lembrete" desabilitada com o motivo | `test:falhas` (bloqueada, negada, módulo ausente) | André Luiz (versão inicial); Edson Henrique (acompanha a remarcação); Gustavo dos Santos (lembrete opcional) | Acompanha remarcação e cancelamento feitos em outro aparelho (DA-16) |
| Push | 09 | `services/notificacoes.js` (`situacaoPush`) | Cadastro de consulta | Indisponível: o motivo aparece embaixo do lembrete | `test:falhas` (Expo Go) | Edson Henrique | Estado "push indisponível" na tela |
| Conflitos sem travar / sincronização em segundo plano | 10–11 | — | — | **Não implementado** (o conflito é conferido na API, com 409) | `CrudControllerTest` (409) | — | Declarado como pendência |
| Mapa da clínica | 12 | `components/MapaClinica.js` (`.web.js` no navegador) | Localização | Sem localização: o mapa mostra só a clínica; endereço, distância e tempo também em texto | Manual | Edson Henrique | — |
| SMS (app de mensagens) | 13 | `services/sms.js` | Consultas | Aparelho sem SMS: a opção não aparece; erro ao abrir: aviso | `test:falhas` | Edson Henrique | — |
| SMS (gateway pelo servidor) | 13 | `services/sms.js`, `SmsController` (back) | Consultas, SMS enviados | Gateway fora do ar (503) ou sem rede: avisa e oferece o app de mensagens | `SmsGatewayTest`, `SmsGatewayForaDoArTest`, `test:falhas` | Edson Henrique | Gateway **simulado** novo (DA-17) |
| API Spring, perfis, pedidos e remarcação | — | `back/` | Todas | Erros como `{ "erro": ... }` em português; 403 para perfil sem permissão | `PerfisTest`, `RemarcacaoPedidosTest` | Gustavo dos Santos; André Luiz (regras de agendamento e cancelamento, migrations e Render, PR #42) | — |
