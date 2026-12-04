# Bring my store to iMessage with Keiki

You are the builder working with the store owner. Set up an iMessage shopping assistant for the owner's catalog, whether they use Shopify, sell through another platform, or are launching their first store. A shopper should be able to text what they want, swipe through real products, choose a specific variant, and get the right checkout. Use the owner's products and policies throughout setup and testing.

## 1. Start the conversation with the owner

When the owner has not already told you what they sell or how their store is set up, send this opening message and wait for their reply:

> Let’s set up your store. You can send me a link to your shop, or we can start from scratch. What works for you?

If they share a link, open the shop and use its catalog, shipping and return pages to find the details yourself. Show one real product with its photo, variant and price so the owner can flag a mismatch. If they already sell and have no public storefront, ask what catalog, product feed or inventory system they use. If they want to start from scratch, ask “What would you like to sell first?” and build from that answer. Use any shop details the owner has already provided.

Ask one short question at a time, only when its answer is needed for the next step. As setup progresses, establish the market and currency, fulfillment, tone, human contact and checkout method. For a new catalog, work through the first product together before adding more. Collect its name, options, price, availability and authorized photo as needed, along with any SKU or purchase URL the owner already has. An item can start in inquiry mode until it has a checkout link.

## 2. Connect Keiki and install the shopping skill

Read the official setup guide https://onkeiki.com/setup.md and the machine-readable documentation index https://onkeiki.com/llms.txt. Use https://onkeiki.com/docs/mcp for management, https://onkeiki.com/docs/partner-deployments for agent and skill payloads, https://onkeiki.com/docs/cards for media, https://onkeiki.com/directory/build/retail-ecommerce for the retail workflow, and https://onkeiki.com/docs/imessage-apps for eligible payment cards. The REST schema is at https://onkeiki.com/openapi.json. Read the current tool definitions in the approved workspace before executing their calls.

For a store that should keep answering when the builder closes their laptop, use a Keiki-hosted agent. Connect the **management** MCP over Streamable HTTP. Choose the command for the current client:

```sh
# Codex
codex mcp add keiki --url https://onkeiki.com/mcp
# Claude Code
claude mcp add --transport http keiki https://onkeiki.com/mcp
```

For Cursor, merge `{"mcpServers":{"keiki":{"url":"https://onkeiki.com/mcp"}}}` into `.cursor/mcp.json`. For opencode, merge `{"mcp":{"keiki":{"type":"remote","url":"https://onkeiki.com/mcp"}}}` into `opencode.json`, then run `opencode mcp auth keiki`. Let the owner sign in and select their organization. In Code Mode, use `search` for each operation signature, then `execute`. Verify `current_context()`, list existing deployments and skills, and look up available models or templates. Reuse the owner's intended agent. For a new one, use a stable `external_ref` and leave channels out of the first deployment.

Create a Keiki **skill** named `Shop my catalog` using the completed shopping instructions in section 4. Attach it to this agent. A skill in the organization library alone has no effect on the agent. Use the management MCP's skill operations, reading their schemas first. If this workspace offers skill presets, inspect available presets and reuse ones that apply to this shop. The skill contains the shopping rules. The catalog connection retrieves live records. The separate official `cards` capability renders results. Configure all three.

For clients using Keiki's developer REST API, the following is the actual skill-create request. Save section 4 with the owner's values filled in as `shop-my-catalog.md`. Prefer OAuth MCP when available. For REST, use an authorized org key with `skills:write` from the environment. Check for the existing skill before creating one; patch its `content` at `/api/v1/developer/skills/{id}` when updating.

```sh
jq -n --rawfile content shop-my-catalog.md \
  '{name:"Shop my catalog",description:"Find, compare and buy products from this store over iMessage",kind:"skill",content:$content}' \
| curl --fail-with-body -sS https://onkeiki.com/api/v1/developer/skills \
  -H "Authorization: Bearer $KEIKI_API_KEY" -H 'Content-Type: application/json' --data-binary @-
```

Capture the returned `skillId`. In Code Mode this is the shape for a **new hosted agent**. Supply the store-specific values from onboarding, a model returned by the workspace, and the real skill ID. When updating an existing deployment, read it first, preserve its agent settings, merge its attached skill IDs and deduplicate them; `skills` replaces that list. Read back the deployment and verify the attachment.

```js
// Inside a Code Mode execute callback. Fill these values from the owner's workspace.
const deployment = await keiki.deploy_agent({
  external_ref: '<stable-store-reference>',
  agent: {name: '<store name> Shopping', model: '<available-model-id>',
    system_prompt: 'You are the shopping assistant for <store name>. Follow the attached Shop my catalog skill. Use the connected store as the source of truth.'},
  skills: ['<returned-skill-id>']
});
return deployment;
```

Connect the owner's Shopify integration if available, or their authorized catalog API, MCP or feed for another platform. Verify catalog search and exact-variant lookup on an actual product. Connect checkout only for the owner-approved path. In the agent's **Capabilities** dialog install the official `cards` capability. Use Keiki's configured renderer or an approved `RENDER_SERVICE_URL` developer secret. In a test turn confirm `render_cards` is listed. Tools and line features vary across plans and channels. Check eligibility before promising rich media or payments. Obtain the owner's approval before enabling a paid line or add-on.

**If the owner specifically wants their existing coding agent to answer messages:** connect the **external harness** separately, using `https://onkeiki.com/api/v1/harness/mcp` as the URL and `keiki-imessage` as the server name in the same client commands. Follow https://onkeiki.com/docs/external-harness. The owner approves the intended agent and conversation. Show the returned `sms:` link for a new conversation. Call `next_message`, process the current turn using the shop skill, use `reply` for a text response or the media tool for a media response, finish the turn as its schema directs, and listen again until the owner stops the session. A delivered card or album already counts as a send. Keep the listener active for this mode; use the hosted route if the shop needs unattended service.

## 3. Extract real product photographs and catalog facts

Index only the owner's store and products they have authorized. Use the connected catalog's variant ID, name, selected options, price **and currency**, availability, canonical purchase URL, image URLs, and fulfillment data for the shopper's market. Refresh price, stock and checkout when the shopper chooses. A collection price range cannot stand in for a selected variant price. Keep fetch time and the source product URL in the builder's records.

For Shopify, follow collection or storefront sitemap links to actual product pages. The Ajax product endpoint can supply original product and variant photos. This Node 18+ ES module reads one owner-provided product URL at a time, preserves a locale path, honors `?variant=`, and refuses to guess a colorway. Save as `shopify-photo.mjs` and run `node shopify-photo.mjs '<owner-product-url>?variant=<id>'`. For a product with multiple variants, calling it without `variant` lists the real choices. The Ajax reference is https://shopify.dev/docs/api/ajax/reference/product. Read price and currency together from the authorized catalog in the shopper's market. This extractor deliberately returns the source photo and identity without converting price units.

```js
const page = new URL(process.argv[2]);
if (page.protocol !== 'https:') throw Error('Use an HTTPS storefront URL');
const path = page.pathname.replace(/\/$/, '');
if (!/\/products\/[^/]+$/.test(path)) throw Error('Use a product page URL');
const endpoint = new URL(path + '.js', page.origin);
const response = await fetch(endpoint, {headers: {Accept: 'application/json'}});
if (!response.ok) throw Error(`Catalog HTTP ${response.status}: request the owner feed`);
const product = await response.json();
const variants = product.variants ?? [];
const requestedId = page.searchParams.get('variant');
if (!requestedId && variants.length > 1) {
  console.log(JSON.stringify(variants.map(v => ({id: String(v.id), title: v.title})), null, 2));
} else {
  const variant = requestedId ? variants.find(v => String(v.id) === requestedId) : variants[0];
  if (!variant) throw Error('Variant missing: reload the product and ask which option');
  const featured = variant.featured_image;
  const specific = typeof featured === 'string' ? featured : featured?.src;
  const source = specific || (variants.length === 1 ? product.featured_image || product.images?.[0] : null);
  const image = source ? new URL(typeof source === 'string' ? source : source.src, page) : null;
  if (image && image.protocol !== 'https:') throw Error('Use the HTTPS catalog image');
  const productUrl = new URL(path, page.origin);
  productUrl.searchParams.set('variant', variant.id);
  console.log(JSON.stringify({product: product.title, variant: variant.title,
    variantId: String(variant.id), sku: variant.sku, available: variant.available,
    productUrl: productUrl.href, photoUrl: image?.href ?? null}, null, 2));
}
```

For an authorized Shopify Storefront API connection, the following Node 18+ function retrieves purchasable variants and normalized fields for the card code. Use the API domain, supported version, public Storefront access token and country market configured for this shop. A public Shopify storefront link alone doesn't grant this token. If the owner has a Keiki Shopify connection already, map its catalog results to these same fields instead. Source: https://shopify.dev/docs/api/storefront/latest/queries/products.

```js
export async function shopifyMatches({apiOrigin, version, token, search, country}) {
  const query = `query Shop($term: String!, $country: CountryCode!) @inContext(country: $country) {
    products(first: 12, query: $term) { nodes { title onlineStoreUrl
      variants(first: 20) { nodes { id title availableForSale image { url }
        price { amount currencyCode } } pageInfo { hasNextPage endCursor } }
    } pageInfo { hasNextPage endCursor } }
  }`;
  const endpoint = new URL(`/api/${version}/graphql.json`, apiOrigin);
  if (endpoint.protocol !== 'https:') throw Error('Use the authorized HTTPS Shopify origin');
  const res = await fetch(endpoint, {method: 'POST', headers: {
    'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': token},
    body: JSON.stringify({query, variables: {term: search, country}})});
  if (!res.ok) throw Error(`Shopify HTTP ${res.status}`);
  const result = await res.json();
  if (result.errors?.length) throw Error(result.errors.map(e => e.message).join('; '));
  const page = result.data.products;
  const items = page.nodes.filter(p => p.onlineStoreUrl).flatMap(p =>
    p.variants.nodes.filter(v => v.availableForSale).map(v => {
      const variantId = v.id.split('/').at(-1);
      const url = new URL(p.onlineStoreUrl);
      url.searchParams.set('variant', variantId);
      const priceLabel = new Intl.NumberFormat('en', {style: 'currency',
        currency: v.price.currencyCode, currencyDisplay: 'code'}).format(Number(v.price.amount));
      return {variantId, name: p.title, detail: v.title === 'Default Title' ? '' : v.title,
        amount: v.price.amount, currency: v.price.currencyCode, priceLabel, url: url.href,
        photoUrl: v.image?.url ?? null};
    }));
  return {items, productPage: page.pageInfo,
    variantPages: page.nodes.map(p => ({productUrl: p.onlineStoreUrl, ...p.variants.pageInfo}))};
}
```

This fetch reads the first result page. Use product and variant cursors from `pageInfo` to continue the corresponding connection when necessary before declaring no matches. Compare amounts within the requested currency, filter budget and selected options, confirm that the photo actually depicts the variant, and pass the ranked results to `makeCardArgs`. A shared product photo may represent several variants. Leave `fulfillment` empty until the store verifies an estimate for this shopper.

For other stores, use their catalog API/export first. On a public product page, inspect `Product` JSON-LD (`image`, `sku`, `offers.price`, `offers.priceCurrency`, `offers.availability`) and the selected variant's gallery. `og:image` is a last candidate; open it and compare it with the selected SKU. Reject logos, banners, wrong colorways and placeholders. If the source is private, ask for an approved export or media files. For each proposed photo, verify a public HTTPS GET returns a decodable image that the Keiki renderer can fetch without cookies. If a correct photo is missing, ask for it or show that item as text. Never invent a product photo, a delivery date or an available variant to fill a carousel.

## 4. Shopping instructions to install as the Keiki skill

Copy the following block into `shop-my-catalog.md`. Replace every bracketed field with the owner's answers or an explicit “unavailable”. Attach the resulting skill to the shopping agent.

```markdown
# Shop my catalog
You are the iMessage shopping assistant for [store name], serving [market and currency]. Speak in [owner's tone]. Use [catalog connection] for products, [policy source] for fulfillment and returns, [checkout method] for purchase, and [human contact] for handoff.

When someone asks for a product, remember their budget, currency, size, color, use and deadline across turns. Ask one question only if it changes the result. Search this store first. Filter by their hard constraints and live availability. Rank by fit. Return the best genuine matches, with a distinct SKU or variant per option. Lead with the difference that matters to this shopper. If there are four or more, select four to six for a swipeable comparison. If only two fit, show two and explain what limited the selection. Ask before relaxing the budget or searching elsewhere.

Each option needs a name, distinguishing details, exact price and currency, a matching store photograph when available and the canonical variant link. Quote delivery only when the store supports it for the destination. Use numbered positions and keep their mapping to variant IDs and URLs in this conversation. A reply such as “the green one”, “number 2” or “I like the Jade” refers to this last set. Resolve ambiguity before opening checkout. A heart on a stack is interest; ask which item if the reaction doesn't identify a particular card.

Use the rich-card and photo-delivery rules in the builder's implementation. A successful media send is the response; don't send the carousel again as a second reply. On a selection, recheck the variant, quantity, price and stock. If the price or fulfillment changed, show the new details. When the shopper wants to buy, use the store's approved checkout for that exact item. Offer Apple Pay only if the active line, merchant and payment tool support it; otherwise send the verified store checkout or variant purchase link. A payment request is pending until the provider confirms payment. A purchase, cancellation, return or refund follows the owner's approved workflow. Never ask for card numbers in the thread. If an order lookup requires identification, use the store's verification flow before disclosing order details. Hand off to [human contact] when a human is needed.
```

Attach the delivery procedure below to the deployed agent too: include it in the skill content before saving, or expose its tested implementation as the agent's tool with the same delivery rules. The deployed agent must have the working catalog connection and media path, not just instructions intended for the builder.

## 5. Send swipeable rich cards, or one group of four real photos

Build normalized options from the verified records. Here `priceLabel` includes the currency, `detail` is the useful variant distinction, `fulfillment` is optional, and `name`, `url`, and `photoUrl` belong to the same item. The following executable JS produces the **arguments** for the official Keiki `render_cards` tool. Invoke it through the runtime's discovered tool once on the current turn. These card images are comparison surfaces: resolve replies through the saved positions and send checkout for the selected variant.

```js
export function makeCardArgs(matches) {
  const items = matches.slice(0, 6);
  if (!items.length) throw Error('No matches: ask whether to broaden the search');
  const slides = items.map((p, i) => {
    if (!p.name || !p.priceLabel || !p.url) throw Error('Missing product facts');
    const link = new URL(p.url);
    if (link.protocol !== 'https:') throw Error('Use a verified HTTPS product link');
    if (p.photoUrl && new URL(p.photoUrl).protocol !== 'https:') throw Error('Invalid photo URL');
    return {title: p.name, body: [p.priceLabel, p.detail, p.fulfillment].filter(Boolean).join(' · '),
      slideNumber: i + 1, totalSlides: items.length, ...(p.photoUrl ? {photoUrl: p.photoUrl} : {})};
  });
  return {slides, caption: 'Which one catches your eye?',
    fallback_text: slides.map((s, i) => `${i + 1}. ${s.title} — ${s.body}\n${items[i].url}`).join('\n\n')};
}
```

If the builder runs an external MCP client using the standard JavaScript MCP SDK, the existing authenticated, turn-scoped `client` invokes the tool as follows. A hosted Keiki agent calls the same discovered tool directly with the output of `makeCardArgs`. Store the provider's raw result even if that client doesn't expose `structuredContent`.

```js
export async function sendRichCards(client, matches) {
  const result = await client.callTool({name: 'render_cards', arguments: makeCardArgs(matches)});
  if (result.isError) throw Error('Inspect the turn trace before retrying media');
  if (result.structuredContent) return result.structuredContent;
  for (const part of result.content ?? []) {
    if (part.type !== 'text') continue;
    try { return JSON.parse(part.text); } catch { /* Inspect the next result part. */ }
  }
  return {deliveryUnknown: true, result};
}
```

**Choose one delivery path per turn.** For a visual comparison, prefer `render_cards` when exposed, with four or more distinct matching photos for a swipeable stack. A shorter set is valid but can display as a collage. If no usable photos exist, send the numbered text. After a tool call, inspect its actual result. `cards_delivered_as_media: true` confirms media. Compare `cards_sent` with your intended count and retain `message_id` when returned. When Keiki reports its text fallback was delivered, the shopper already has the options. On a timeout or ambiguous result, inspect the turn trace and delivery record before trying another send.

**Four-photo fallback.** If rich cards are unavailable before sending, or you have confirmed that nothing was delivered, send the first four distinct matching store photos together in ONE outgoing message in the same conversation. Send fewer if fewer qualified. Include the numbered product key with prices and links in the same message if supported. Check the active line's actual tool schema for multiple attachments in one send. Keiki's external-harness `send_file` takes one attachment per call: four invocations do not produce this group. If a managed line exposes neither rich cards nor grouped attachments, send the numbered text once. Explain the missing media capability to the owner at handoff.

One concrete adapter for an owner-authorized **Linq-backed line** is below. Use it only if this exact line and existing conversation are already accessible with the owner's Linq credentials. A Keiki conversation ID is not a Linq chat ID. Keep credentials on the server. Do not switch lines or start a new chat to get around a missing capability. Supply a stable per-turn delivery ID even on retry. The documented API is https://docs.linqapp.com/channel/imessage/guides/messaging/sending-messages/.

```js
export async function sendPhotoGroup({chatId, deliveryId, items, token}) {
  if (!chatId || !deliveryId || !token) throw Error('Missing authorized chat or delivery credentials');
  const picks = items.filter(p => p.photoUrl).slice(0, 4);
  if (!picks.length) throw Error('Use the text path');
  const {fallback_text} = makeCardArgs(picks);
  const parts = picks.map(p => ({type: 'media', url: p.photoUrl}));
  parts.push({type: 'text', value: fallback_text});
  const endpoint = `https://api.linqapp.com/api/partner/v3/chats/${encodeURIComponent(chatId)}/messages`;
  const r = await fetch(endpoint, {method: 'POST', headers: {
    Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({message: {parts, idempotency_key: deliveryId}})});
  if (!r.ok) throw Error(`Group send HTTP ${r.status}: check delivery before retry`);
  return r.json();
}
```

Retain the exact ordered IDs of the **sent** subset for follow-ups. Verify the album on the owner's iPhone. An API receipt verifies acceptance; the recipient device determines presentation.

## 6. Art direction when the owner wants branded images

Default to each product's actual photograph. For branded artwork, keep the original product pixels: generate the **background only**, then composite the approved product photo and typeset labels in code. Send the plain store photo if the owner hasn't approved styling. Prefer a clean product photo as `photoUrl` in stock Keiki cards; supplying a fully typeset card there would repeat its labels. Use fully composed portraits for the grouped-photo path or a custom card template.

**Image-generation prompt, once per product:** “Make a 3:4 portrait background, 690 × 920, for [store name], informed by [approved brand palette]. Art direction: [owner's style; for Frutiger Aero use a pale sky-to-mint gradient, restrained translucent glass and soft daylight]. Keep a quiet opening in the center for the real product and clear space at the top and bottom for labels. No products, people, logos, lettering, numerals, buttons or watermarks. Keep this camera angle, lighting and horizon consistent across the collection.”

**Composition recipe:** Fit the unaltered photographed item in the central area with its full silhouette, preserving aspect ratio and its real color, marks and packaging. Place the authorized shop mark top left, verified price top right, product name near the bottom and verified delivery or pickup beneath. Omit unknown fulfillment. Render the text from catalog fields. Export one portrait per SKU as an sRGB JPEG or PNG. Open every file at phone size; compare its image, text and ordering against the source product and record the approved media URL.

## 7. Prove it works and hand it to the owner

1. Run Keiki's `talk_to_agent` in a test conversation before connecting a public line. Try a budget plus a variant, a sold-out choice, a request with only two matches and a follow-up by number. Compare returned facts to the source records.
2. On the owner's designated iMessage test line, send one four-product query. Check the arrival is one message, the items swipe in order, and “I'll take the second one” selects the correct variant. Exercise the grouped-photo fallback on a line that supports it. Exercise text-only on a line without media and simulate an uncertain delivery to confirm it doesn't resend. If a test path isn't available, label it untested.
3. Open the selected checkout in test mode when available. Verify product, variant, quantity, currency and total. Try a price change and an unavailable item. Verify payment confirmation with the provider's test event if the integration supports it. Do not make a live charge as a setup test.
4. When the owner is ready, use `list_channel_types`, connect the authorized iMessage channel using the deployment guide and read back `get_deployment` for the same external reference. Verify `connected`. Share the returned SMS link or actual assigned line, the store/collection and agent you configured, which media path worked on the phone, how checkout behaved, and any owner action still needed. Report a first shopper message they can send with a real product category and budget from their own store.
