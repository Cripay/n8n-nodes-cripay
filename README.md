# Cripay for n8n

Get paid in crypto from an [n8n](https://n8n.io) workflow. Create payment links, payments and invoices that people pay in USDT, USDC, Bitcoin and more, and start a workflow when one is paid.

[Cripay](https://cripay.app) is a crypto payment gateway. Prices are in your currency, the customer pays from any wallet or exchange, and the money goes to the wallet you set, or to your Cripay balance until you set one.

## Installation

In n8n, open **Settings → Community Nodes → Install** and enter:

```
@cripay/n8n-nodes-cripay
```

## Credentials

1. Sign up at [cripay.app](https://cripay.app) with an email or a wallet.
2. Open **Developers → Keys** and create a test key. It starts with `cpr_test_`.
3. In n8n, add a **Cripay API** credential and paste the key.

With a test key every payment is simulated: open its checkout page and press **Simulate a successful payment**. To take real payments, use a key that starts with `cpr_live_`.

The nodes only create and read charges. They cannot send money, withdraw it or change where you receive it, so leave the payout permissions out of the key.

## Nodes

### Cripay

| Resource | Operation | What it does |
| --- | --- | --- |
| Payment Link | Create | A page to send to one person or many. With a fixed price, or the customer writes the amount, from a minimum you set. The address is in `url`. |
| Payment | Create | Charges one customer once. The address of the checkout page is in `checkout_url`. |
| Payment | Get | Reads a payment. `status` is `confirmed` or `overpaid` when it is paid. |
| Invoice | Create | An invoice with its lines and a page to pay it. The address is in `url`. |

If you turn on **Retry On Fail**, a repeated request does not charge twice: Cripay answers with the charge it already made.

### Cripay Trigger

Starts the workflow when a payment is confirmed, overpaid, underpaid, expired, held, failed, created or seen on the network. By default it starts with the two that mean paid: confirmed and overpaid.

Activating the workflow registers its address in Cripay, and deactivating it removes it. The trigger checks the signature of every event and answers 400 to any that Cripay did not send. n8n needs a public address for this.

Cripay sends an event again when it gets no answer, so the same one can arrive twice. It has the same `id` both times.

## Example

Send an invoice and thank the client when they pay:

1. **Cripay** (Invoice → Create), then an email node with `{{ $json.url }}`.
2. In another workflow, **Cripay Trigger** (Payment Confirmed, Payment Overpaid), then an email node. The payment is in `{{ $json.data.payment_intent }}`.

## Compatibility

Tested with n8n 2.50. It has no dependencies.

## Resources

- [Cripay's documentation](https://cripay.app/docs)
- [n8n community nodes](https://docs.n8n.io/integrations/community-nodes/)

## License

[MIT](LICENSE)
