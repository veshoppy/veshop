# Estrutura do site da Mega Eletrônicos (observada em 19/12/2026 no navegador)

Listagem server-rendered, 45 produtos por página, paginação por `?page=N`.
- Perfumaria: https://megaeletronicos.com/producto/categoria/perfumaria/18  (3097 produtos, ~69 páginas)
  Subcategorias (filtro `?parent_id=ID` na URL da categoria): Body Splash & Colônia=7120272, Perfume Capilar=7120310, Perfume Feminino=180102, Perfume Infantil=180103, Perfume Masculino=180101, Perfume Unissex=180106
- Cosméticos: https://megaeletronicos.com/producto/categoria/cosmeticos/17  (1542 produtos, ~35 páginas)
  Subcategorias: Capilar=1804, Maquiagens=401, Skincare=180503, Cuidados & Higiene Corporal (id não capturado; descobrir no HTML via links contendo parent_id, ou rotular "Corpo e banho" o que sobrar)
- Uma página além da última retornou resposta vazia (ERR_EMPTY_RESPONSE). Parar quando a página vier sem cards ou com erro.
- Requisições rápidas demais podem ser bloqueadas: usar 1 requisição a cada 1,5 a 3 s, User-Agent de navegador comum, retry com backoff.

Card de produto: `a.p-card` (href = https://megaeletronicos.com/producto/{ID}/{slug})
```
a.p-card.catalog-product-card
  div.product-card-image-wrap
    div.product-card-badges-top > span "Em estoque"   (disponibilidade; pode ter outros textos, ex. selo "Mega Ofertas de Natal")
    img (src = https://resource.megaeletronicos.com/uploads/Product/new/....webp, pode ter query string; também checar data-src)
  div.product-card-body
    div.product-card-info
      div.product-card-meta ... span "Cód: 1477306"
      h3.p-title "Perfume Masculino Armaf Club de Nuit Intense Man EDP 200 ml"
      div.product-card-shipping > span.product-card-list-stock "Em estoque"
    div.product-card-footer
      div.product-card-price-col
        span "U$ 43,00"            (preço em dólar, vírgula decimal)
        span "R$ 249.40"           (preço da Mega em reais, ignorar)
        Em promoção: span "U$ 24,75" (antigo), span "U$ 20,90" (atual), span "R$ ..."
        Alguns produtos vêm sem nenhum span de preço (sob consulta) -> marcar como "consultar".
```
Todos os cards vistos nas páginas 1 e 2 estavam "Em estoque" (a listagem parece só mostrar itens disponíveis). A disponibilidade do site VE Shop = mesmo selo da Mega; produto que sumir da listagem = indisponível.
