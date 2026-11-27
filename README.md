# LootDeal

Aplicativo mobile em **React Native (Expo Go)** para monitorar promoções de jogos de PC, comparar preços entre lojas e verificar o menor preço histórico.

## Funcionalidades

- **Ofertas em alta:** listagem ao vivo com paginação infinita, filtros por loja (Steam, Epic Games, GOG, Fanatical, Humble) e ordenação (Destaques, Maior desconto, Menor preço, Nota 85+, Mais recentes).
- **Busca com histórico:** pesquisa em tempo real com histórico recente salvo localmente.
- **Detalhes completos do jogo:** capa oficial em alta resolução, avaliações destacadas do **Metacritic** e **Steam**, termômetro de menor preço histórico, comparação direta entre lojas, descrição em português e requisitos mínimos/recomendados de PC.
- **Verificador "Roda no meu PC?":** compara os requisitos de cada jogo com o perfil de RAM e placa de vídeo configurado pelo usuário.
- **Alertas de preço-alvo:** lista de desejos persistida localmente (`AsyncStorage`) com verificação de preços ao vivo e compartilhamento nativo de ofertas.
- **Personalização:** 5 temas dinâmicos (Grafite, Branco, Neon, OLED Puro e Steam Clássico) e alternância entre BRL (cotação ao vivo) e USD.

## Como rodar no PC (Expo Go)

```bash
git clone https://github.com/matheuslm-dev/lootdeal.git
cd lootdeal
npm install
npx expo start
```

Se o PC e o celular estiverem em redes diferentes (ex.: rede da faculdade + 4G/5G):

```bash
npm run tunnel
```
