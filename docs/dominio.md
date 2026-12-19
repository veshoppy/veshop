# Domínio da VE Shop: opções e recomendação

Pesquisa feita em 19/12/2026. Preços em dólar (US$) ou euro, sem impostos. Podem mudar.

## Decisão: .com

A escolha foi um endereço .com, o mais barato e o mais conhecido.

### Onde comprar um .com

| Registrador | 1º ano | Renovação (por ano) | Observação |
|---|---|---|---|
| **Porkbun** (recomendado) | US$ 11,06 a 11,81 | igual ao 1º ano | Painel simples. Os registros DNS ficam na própria Porkbun. |
| Cloudflare Registrar | US$ 10,44 | US$ 10,44 | O mais barato, mas obriga a usar o DNS da Cloudflare e tem um ajuste extra para o GitHub Pages (ver abaixo). |
| Namecheap | US$ 5,98 | US$ 13,98 | Barato só no primeiro ano. |

**Recomendação: Porkbun.** Custa cerca de US$ 1 a mais por ano que a Cloudflare, mas é mais simples: você compra, abre a tela de DNS do domínio e cola 5 linhas (o README explica). Não precisa mudar nada de servidor. O preço não sobe na renovação.

Na Cloudflare, quem usa GitHub Pages precisa deixar os registros como "DNS only" (nuvem cinza). Se ficar a nuvem laranja, o certificado de segurança (o cadeado do HTTPS) do GitHub pode não ser emitido. É um passo a mais em que é fácil errar.

O pagamento é em dólar no cartão de crédito internacional. O valor final em reais depende do câmbio e do IOF do cartão.

### Sugestões de nome .com

| Nome | Situação em 19/12/2026 |
|---|---|
| veshop.com | **Ocupado.** Registrado desde 2006 por outra pessoa (registrador Bizcn), vence em 2027. |
| veshopstore.com | Parece livre |
| veshoppy.com | Parece livre |
| veshopparaguay.com | Parece livre |
| veshopperfumes.com | Parece livre |
| veshopcde.com | Parece livre (CDE = Ciudad del Este) |

Como verifiquei: consultei a base oficial dos domínios .com (Verisign RDAP). Para veshop.com ela devolveu os dados do dono. Para os outros ela respondeu "não encontrado", que é o que acontece com nomes livres. Isso não é garantia: confirme na busca da Porkbun antes de pagar. Alguém pode registrar o nome a qualquer momento.

## Outras opções (apenas para referência)

### .shop
Promoção forte no 1º ano, mas a renovação é cara.
* Porkbun: US$ 2,06 no 1º ano, US$ 31,41 na renovação.
* Namecheap: US$ 0,98 no 1º ano, US$ 48,98 na renovação.
* Cloudflare: US$ 30,20 por ano.

### .com.py (Paraguai)
* Direto no NIC.PY (registro oficial do Paraguai): 160.000 guaranis por ano. Empresa estrangeira só pode pedir por meio de representante estabelecido no Paraguai, e pelo menos o contato de cobrança precisa morar no Paraguai. O pagamento é feito em pontos no Paraguai (escritório do CNC em San Lorenzo, PagoExpress, bancos locais).
* Por revendedores internacionais, sem exigência de morar no Paraguai: OVHcloud US$ 93,19 no 1º ano e US$ 101,29 na renovação; DonDominio € 91,95 por ano mais IVA; EuroDNS US$ 204,28 por ano.
* Fica cerca de 9 vezes mais caro que um .com.

## Atenção sobre a hospedagem grátis (GitHub Pages)

As regras do GitHub Pages dizem que ele não deve ser usado como hospedagem grátis de negócio online ou loja virtual cujo foco principal é fazer transações comerciais. O site da VE Shop é um catálogo: não recebe pagamento nem senha, e o pedido é feito pelo WhatsApp. Mesmo assim, é uma área cinzenta. Se o GitHub reclamar, o mesmo site pode ir para outro serviço gratuito (por exemplo, Cloudflare Pages) sem perder o domínio. O domínio é seu e pode ser apontado para outro lugar.

## Fontes

* Porkbun .com: https://porkbun.com/tld/com
* Porkbun .shop: https://porkbun.com/tld/shop
* Comparação .com Cloudflare, Porkbun, Namecheap (dez/2026): https://dev.to/devtoolpicks/namecheap-vs-porkbun-vs-cloudflare-registrar-vs-godaddy-for-indie-hackers-in-2026-35cd
* Preços .shop (Namecheap, Porkbun, Cloudflare): https://domainoffer.net/tld/shop e https://domainoffer.net/tld/shop/namecheap
* Cloudflare Registrar: https://www.cloudflare.com/products/registrar/
* NIC.PY preços: https://nic.py/en/pricing.php
* NIC.PY perguntas frequentes (estrangeiros): https://nic.py/en/faq.php
* NIC.PY procedimento: https://nic.py/en/procedures.php
* OVHcloud .com.py: https://www.ovhcloud.com/en/domains/tld/compy/
* DonDominio .com.py: https://www.dondominio.com/en/products/domains/py/
* EuroDNS .com.py: https://www.eurodns.com/domain-extensions/com.py-domain-registration
* Consulta de dono de domínio .com (Verisign RDAP): https://rdap.verisign.com/com/v1/domain/veshop.com
* Limites e usos proibidos do GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
