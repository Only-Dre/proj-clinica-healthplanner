# DA-17 — SMS por dois caminhos: gateway simulado na API e app de mensagens

**Contexto:** o SMS de confirmação e cancelamento só abria o app de mensagens do aparelho
(`expo-sms`), e o usuário precisava tocar em enviar. Não funcionava no navegador nem em
aparelho sem chip. Um gateway real (Twilio, Zenvia) exige conta paga e chave secreta, que o
time não tem.

**Decisão:** a API ganhou `POST /sms` e `GET /sms` (`SmsController`), um gateway **simulado**:
recebe telefone e mensagem, valida e registra numa caixa de saída em memória, sem enviar de
verdade. O app (`services/sms.js`) oferece os dois caminhos: **pelo servidor** e **app de
mensagens**. Se o gateway falhar, oferece o app de mensagens. A recepção vê a caixa de saída
na tela **SMS enviados**. `SMS_GATEWAY_DISPONIVEL=false` faz o gateway responder 503, para
mostrar a falha tratada.

**Alternativas consideradas:**

- *Gateway real:* custo e chave secreta; a chave ficaria na API, nunca no app (DA-08).
- *Servidor Node separado na porta 3002, como no material da aula:* a porta 3002 já é a da
  API Spring. Mais um processo para subir, sem ganho: o gateway na própria API usa o mesmo
  login e as mesmas permissões (só a recepção).

**Consequência:** o caminho "pelo servidor" está pronto para um gateway real, mudando só o
método `enviar()` do `SmsController`. Até lá, nenhuma mensagem sai do servidor; isso aparece
na tela e no README, e não é escondido.
