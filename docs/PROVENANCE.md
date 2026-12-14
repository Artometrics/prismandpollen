# Prism & Pollen provenance

Prism & Pollen is the name on this preview. It is not the reference house and it does not sell those goods.

## Catalog

`src/data/reference-catalog.json` is the twelve-product handoff plus images taken from ordinary public product HTML on 8 November 2026. Files are in `public/reference/`. Rights are not cleared. Stock is unknown. Prices are the public amounts, not an offer.

These public `og:image` files name a different garment and are not used:

- Sebastiane Skirt: a Lois tank campaign frame
- The Jane Blouse: a Shep jean frame
- Lavon Linen Pant: a Monttee frame

Sebastiane’s stored image is the named flat lay only.

The studio photographs in `public/brand/` were a substitute catalog. They are no longer used as the products.

`public/brand/mono.png` is original artwork used on the concept rail and piece cards (Dec 2026 test-site handoff). No new third-party campaign imagery was added for the grain hero or garment rail.

## Captures

The supplied screenshots do not include mobile collection, product, cart, or search; a full desktop home; a collection footer; or any motion. Those states are not filled in from memory. The ledger is `docs/FIDELITY.md`.

## Off

Payments, accounts, email, SMS, reviews, gift-card issuance, inventory, and fulfillment are off. No policy, history, shop, or contact detail is invented. The bag stays in `localStorage` under `prism-pollen.cart.v1`.

## Indexing

`robots.txt`, the page meta tag, and `X-Robots-Tag` in `firebase.json`, `netlify.toml`, and `public/_headers` ask crawlers not to index this prototype. This branch was not deployed.
