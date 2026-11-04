# Identificação de obras — Museu AMF (protótipo)

Especificação completa: [specs.md](specs.md).

## Rodar o front (etapa 2: dados fixos, sem back-end)

```bash
cd frontend
npm install            # também copia A-Frame, MindAR, troika e a fonte para public/
npm run dev            # http://localhost:5173
```

No notebook, `localhost` já conta como HTTPS: dá para testar com a webcam,
apontando para a obra aberta na tela do celular.

### No celular (precisa de HTTPS)

Com o `npm run dev` rodando, em outro terminal:

```bash
docker run --rm --network host cloudflare/cloudflared tunnel --url http://localhost:5173
```

Abra no celular a URL `https://....trycloudflare.com` que aparece no log
e aponte a câmera para uma das obras de `content/targets/` (na tela ou impressa).

## Trocar ou adicionar obras

1. Coloque a imagem em `content/targets/` com o prefixo do índice (`03-nome.jpg`).
2. `cd frontend && npm run compile-targets` (gera `public/ar/targets.mind`, ~10 s por imagem).
3. Cadastre a obra com o mesmo `targetIndex` (por enquanto em `src/features/artworks/artworks.ts`).
