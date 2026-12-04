# DA-14 — Serviços de terceiros em `httpExterno.js`, separado do `api.js`

**Contexto:** o ViaCEP era chamado com `fetch` direto em `cep.js`, sem tempo limite. Se o
serviço demorasse, o formulário de médico ficava esperando sem fim. Ao mesmo tempo, o
`api.js` não pode ser usado para terceiros: ele envia o token da clínica em todas as
chamadas e trata 401 como sessão expirada.

**Decisão:** criar `front/src/services/httpExterno.js` para qualquer serviço de terceiros.
Ele exige HTTPS, nunca envia o token, aplica timeout de 8 s e devolve mensagens em
português, com o nome do serviço. `cep.js` passa a usá-lo.

**Alternativas consideradas:**

- *Usar o `request` do `api.js` com uma opção "sem token":* um esquecimento dessa opção
  vazaria o token da clínica para outro servidor. Separar os arquivos torna isso impossível.
- *Manter `fetch` direto em cada service:* repete timeout e mensagens em todo lugar, que é o
  problema que a DA-03 resolveu para a nossa API.

**Consequência:** um novo serviço de terceiros (Nominatim, por exemplo) é só uma função que
chama `getJsonExterno`. Telas continuam sem `fetch`. O erro traz `tipo` (`rede`, `timeout`,
`http`, `resposta`) para a tela decidir o que mostrar.
