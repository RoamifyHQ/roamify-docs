// Search snippets for the English API reference. Each line is specific to that
// operation and is 110 to 155 characters. The longer OpenAPI text stays on the page.

export const apiDescriptions: Record<string, string> = {
  'api-reference/health/get-health':
    'Check that the Roamify API is reachable. GET /api/health needs no access token and returns the current status before you place an order.',
  'api-reference/esim-catalog/get-esim-countries':
    'List countries and regions you can sell eSIMs in. Use each returned name as country and each code as countryCode when you call GET /api/esim/packages.',
  'api-reference/esim-catalog/get-esim-packages':
    'Browse eSIM packages by country, days and data size. Pass page and pageSize, and keep requesting until a page returns fewer items than pageSize.',
  'api-reference/esim-catalog/get-compatible-devices':
    'List phones and other devices that can install an eSIM. GET /api/compatible-devices takes no parameters and returns the current compatibility list.',
  'api-reference/orders/create-esim-order':
    'Create an eSIM order paid from your partner balance. Each eSIM comes back with an esimId. Pass it to POST /api/esim/apply to generate the profile.',
  'api-reference/orders/get-esim-order':
    'Look up one eSIM order by orderId or referenceId. Send exactly one of those query parameters. Use this after a timeout, before you submit the order again.',
  'api-reference/orders/create-top-up-order':
    'Add a data package to an existing eSIM. Top-up works only when withTopUp is true. Pass iccid and a packageId from GET /api/esim/topup/packages.',
  'api-reference/orders/create-instant-esim-order':
    'Order eSIMs and receive the profiles in one call. You do not call POST /api/esim/apply. Set the client timeout to at least 60 seconds.',
  'api-reference/orders/list-esim-orders':
    'List eSIM orders on your partner account. status, limit and referenceId are optional filters. Use the list to reconcile purchases paid from your balance.',
  'api-reference/esims/apply-esim-profile':
    'Generate an eSIM profile from an esimId, or a referenceId for every eSIM in the order. Allow 90 seconds. If it times out, read the eSIM with GET /api/esim.',
  'api-reference/esims/get-esim-usage':
    'Read how much data an eSIM has used and how much remains. Pass iccid. If withUsageCheck is false, the notes explain why a usage check is unavailable.',
  'api-reference/esims/get-esim-usage-details':
    'Read usage for one eSIM and the records behind it. Pass iccid. If withUsageCheck is false, usage is unsupported and the notes explain what to do.',
  'api-reference/esims/get-compatible-top-up-packages':
    'List top-up packages that can be added to an existing eSIM. Pass iccid. Use a returned packageId with POST /api/esim/order/topup to add data or days.',
  'api-reference/esims/get-esim-packages-history':
    'List the packages already applied to an eSIM. Pass iccid. Use the history when you need to see what a customer has installed on that eSIM.',
  'api-reference/esims/get-esim':
    'Look up one eSIM by iccid or by esimId, but not both. Use esimId when profile generation timed out and the eSIM was still processing.',
  'api-reference/esims/list-esims':
    'List eSIMs on your partner account. status, limit and referenceId are optional. Use the list to find an iccid before you check usage, history or top-ups.',
  'api-reference/esims/send-esim-sms':
    'Send an SMS to an eSIM that your customer has installed. POST /api/esim/sms requires iccid and message in the body. Use it for a short notice to that eSIM.',
  'api-reference/esims/create-esim-link':
    'Create a link your customer opens to install an eSIM profile you already generated. The link is protected by an access code. Provide iccid or esimId.',
  'api-reference/esims/get-esim-events':
    'Read the lifecycle events recorded for an eSIM. Provide at least one of iccid, esimId or referenceId. Use them when support needs the history of that eSIM.',
  'api-reference/balance/get-balance':
    'Read the partner balance that pays for orders. GET /api/balance takes no parameters. Check it before a large order and after you add funds or sell eSIMs.',
  'api-reference/vouchers/create-vouchers':
    'Mint redeemable voucher codes. Each code is backed by an eSIM bundle created up front. Send a unique referenceId. These routes are enabled per API key.',
  'api-reference/vouchers/list-vouchers':
    'List your vouchers, newest first. Omit limit to return every match, or filter by referenceId for one batch. Voucher routes are for selected partners.',
  'api-reference/vouchers/get-voucher':
    'Look up one voucher by its id. Voucher endpoints are enabled per API key. If vouchers are not enabled on your key, this route returns 403.',
  'api-reference/vouchers/get-voucher-by-code':
    'Look up a voucher from the code you gave a customer. The code is trimmed, uppercased and stripped to letters and digits, then it must be 12 characters.',
  'api-reference/vouchers/revoke-voucher':
    'Cancel an ACTIVE voucher and the eSIM behind it. Revoking is permanent and needs no request body. Use it when a code leaked or is no longer wanted.',
  'api-reference/refunds/create-refund-request':
    'Ask Roamify support to refund one eSIM from an order you placed. The request does not move money or revoke the eSIM. Only one open request is allowed.',
  'api-reference/refunds/get-refund-request':
    'Read one refund request. Send exactly one of refundId, esimId or iccid. Use it to see whether the request is still open or already decided.',
  'api-reference/refunds/create-bulk-refund-requests':
    'Request refunds for several eSIMs at once. An invalid entry returns 400 and creates nothing. Entries that are refused individually come back one by one.',
  'api-reference/refunds/list-refund-requests':
    'List your refund requests, newest first. Filters are optional. When nextCursor is not null, send it back as cursor to read the next page of requests.',
  'api-reference/refunds/cancel-refund-request':
    'Withdraw a refund request that is still PENDING. After you cancel it, you can submit a new request for the same eSIM. The refund id is in the path.',
  'api-reference/insurance/get-insurance-countries':
    'List countries whose insurance catalog has an activated product. Use each name as country and each code as countryCode on GET /api/insurance/packages.',
  'api-reference/insurance/get-insurance-packages':
    'List activated insurance products and their packages. This route is not paginated. A country that does not match exactly returns an empty packages array.',
  'api-reference/insurance/get-insurance-package':
    'Read one insurance package and the product it belongs to. Pass packageId. The packages array in the response contains only the package you requested.',
  'api-reference/insurance/create-insurance-order':
    'Reserve one policy per unit of quantity and debit your partner balance. Nothing is issued yet. Issue each policyId with POST /api/insurance/apply.',
  'api-reference/insurance/get-insurance-order':
    'Look up one insurance order. Send exactly one of orderId or referenceId. This route only finds insurance orders. An eSIM order id returns 404.',
  'api-reference/insurance/list-insurance-orders':
    'List insurance orders placed through the API, newest first. status and limit are optional. Orders placed outside the API are not included.',
  'api-reference/insurance/apply-insurance':
    'Issue a reserved policy to a named traveller. Every call needs email and mobile. Other fields follow the package. Repeating an issued policy returns 409.',
  'api-reference/insurance/get-insurance-policy':
    'Read one insurance policy and the requirements stored on it. Pass policyId. Poll here while issuance is still in progress and the document is not ready.',
  'api-reference/insurance/list-insurance-policies':
    'List insurance policies on your account, newest first. orderId, status and limit are optional filters. Use the list to reconcile policies you have issued.',
  'api-reference/exchange-rates/get-currencies':
    'List currencies the exchange rate API can convert. GET /api/currencies takes no parameters. Use a returned code as source or target on GET /api/rates.',
  'api-reference/exchange-rates/get-exchange-rates':
    'Convert between two currencies. source and target are required. Omit time filters to use the latest rate. Do not mix datetime with from, to or interval.',
  'api-reference/affiliate/get-affiliate-packages':
    'List eSIM packages with your affiliate referral link on each one. Call GET /api/esim/affiliate/packages; a purchase through the link is tracked to you.',
  'api-reference/webhooks/esim-status':
    'Sent when an eSIM status changes, including activation or suspension. Roamify POSTs it to your webhook URL. Verify X-Roamify-Signature before processing.',
  'api-reference/webhooks/esim-usage':
    'Sent every 4 hours for an activated eSIM, and at 25, 50, 75, 90 and 100 percent of its data. Verify X-Roamify-Signature, then update usage in your app.',
  'api-reference/webhooks/partner-balance':
    'Sent when your balance drops under the threshold you set, at 75, 50 and 25 percent of it, and when funds are added. Verify the signature before you act.',
  'api-reference/webhooks/affiliate-order':
    'Sent when a customer orders through your affiliate link, so you can record the conversion. Verify X-Roamify-Signature before you trust the POST.',
  'api-reference/webhooks/refund':
    'Sent when support marks a refund request refunded or rejected. Creating or cancelling a request does not send this event. Use event_id to drop a repeat.',
};

for (const [route, text] of Object.entries(apiDescriptions)) {
  if (text.length < 110 || text.length > 155) {
    throw new Error(`API reference description for ${route} is ${text.length} characters`);
  }
}

/** The snippet for one API reference route, such as `api-reference/esims/get-esim`. */
export function apiReferenceDescription(route: string): string {
  const text = apiDescriptions[route];
  if (!text) throw new Error(`Missing API reference meta description for ${route}`);
  return text;
}

