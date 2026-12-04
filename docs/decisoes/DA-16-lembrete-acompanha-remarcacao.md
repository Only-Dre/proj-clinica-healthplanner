# DA-16 — Lembrete reconferido com a API ao abrir Consultas

**Contexto:** o lembrete é uma notificação local, que só existe no aparelho que agendou
(DA-06). Quando o médico remarca uma consulta no aparelho dele (DA-13), ou ela é cancelada em
outro aparelho, o lembrete antigo continuava agendado no aparelho da recepção, na data errada.
O push, que resolveria isso pelo servidor, não funciona no Expo Go.

**Decisão:** o lembrete guarda a data, a hora e a antecedência da consulta. Ao carregar a lista
de Consultas, `sincronizarLembretes` (em `services/notificacoes.js`) compara cada lembrete
agendado com a API: consulta cancelada ou apagada → apaga o lembrete; data ou hora diferente →
reagenda com o **mesmo ID**, para o `notificationId` salvo na consulta continuar válido. Roda
depois que a lista aparece, sem segurar a tela, e o resultado aparece no topo da lista. O
formulário mostra por que o push está indisponível (`situacaoPush`).

**Alternativas consideradas:**

- *Push enviado pelo servidor ao remarcar:* é o caminho certo para produção, mas exige
  development build, credenciais FCM/APNs e o registro do token na API.
- *Tarefa periódica em segundo plano (`expo-background-task`):* também exige development build
  e não roda no Expo Go.

**Consequência:** a correção só acontece quando alguém abre Consultas no aparelho que agendou o
lembrete. Lembretes criados antes desta versão não guardam data e hora; eles só são apagados
se a consulta for cancelada, e não reagendados.
