# Rodha Meta pixel Summary

The Meta pixel (ID 748495253849477\) needs four code changes so that Meta counts only real paid enrolments and can match them to the right people. These are **edits to the existing code**, not a new install: keep the current MetaPixel component and trackMetaPurchase function, and change them as described below.

Root cause:

* **Free course enrolments fire Purchase** with value 0, so Meta optimises paid campaigns towards free signups.  
* **Purchase has no event ID**, so browser and server events can’t be matched (deduplicated).  
* **Only 16% of Purchase events carry customer details** (email, phone and so on), so Meta’s match score is 6.1/10.  
* **No backend Conversions API event.** Purchases that the browser misses (ad blockers, iOS, closed tab) are never counted.

Already done (no developer action needed): a duplicate Purchase tag in Google Tag Manager (GTM-WVXG8HW4) was paused on 21 Dec 2026\. **Do not re-enable it or add Meta Purchase tags in GTM.** Purchase should be sent from the website code only.

| \# | Change | Where | Effort |
| :---- | :---- | :---- | :---- |
| 1 | Send a FreeCourse event for free courses, Purchase only for paid | Checkout success page | 15 min |
| 2 | Add an event ID to Purchase | trackMetaPurchase | 5 min |
| 3 | Pass logged-in user details to the pixel | Pixel helper \+ profile load | 1 hour |
| 4 | Send Purchase from the backend via the Conversions API | Payment webhook | Half a day |

Do 1–3 first and release them together. Change 4 can follow.

## Where the current code lives

The pixel is set up in the Next.js front end. The function names below were read from the live site’s built JavaScript, so the developer should search the source for these names. Exact file paths will differ.

| Name in code | What it does today | What changes |
| :---- | :---- | :---- |
| getMetaPixelId() | Returns "748495253849477" | Nothing |
| MetaPixel component | Loads Meta’s pixel script, calls fbq('init', id) and fbq('track', 'PageView') once on mount | Nothing; the new setMetaUserData() (change 3\) runs after it |
| trackMetaPurchase(value, currency \= 'INR') | Sends fbq('track', 'Purchase', {value, currency}) with no event ID | Add an order ID argument (change 2\) |
| /account/checkout/success page | Calls trackMetaPurchase for every enrolment, free or paid | Branch on amount paid (change 1\) |

The other events Meta receives (ViewContent, InitiateCheckout, CompleteRegistration, Lead, Search, Contact, StartTrial) stay as they are.

## Change 1: Purchase for paid courses only

Free enrolments must send a custom FreeCourse event instead of Purchase. Edit the success page where it currently calls trackMetaPurchase.

1. Find the code on /account/checkout/success that calls trackMetaPurchase(...).  
2. Make sure the page has three values from the order: the amount actually paid (number, in rupees), the order or payment ID, and the course name.  
3. Replace the existing call with this:

if (amountPaid \> 0\) {  
  trackMetaPurchase(amountPaid, 'INR', orderId);  
} else {  
  window.fbq?.(  
    'trackCustom',  
    'FreeCourse',  
    { value: 0, currency: 'INR', content\_name: courseName },  
    { eventID: \`free\_\${orderId}\` }  
  );  
}

4. Make sure this runs **once per order**. A page refresh or a Back press must not send it again. For example, store the order ID in sessionStorage after sending and skip if it is already there.

amountPaid is the final amount after coupons, in rupees (not paise). If the order only has paise, divide by 100\.

FreeCourse is a custom event (trackCustom), not one of Meta’s standard events. It appears in Events Manager after the first free enrolment. To use it as a campaign goal or in reports, create a custom conversion: Events Manager → Custom conversions → Create, then pick the FreeCourse event. Keep the name exactly FreeCourse (no space), because it is case-sensitive.

## Change 2: Event ID on Purchase

The event ID lets Meta treat the browser Purchase and the backend Purchase (change 4\) as one sale instead of two.

1. Find the existing trackMetaPurchase function (it sits next to the MetaPixel component).  
2. Replace it with this version, which adds a third argument:

export function trackMetaPurchase(value: number, currency \= 'INR', orderId?: string) {  
  if (typeof window \=== 'undefined' \|\| \!window.fbq) return;  
  const params \= Number.isFinite(value) ? { value, currency } : {};  
  const options \= orderId ? { eventID: \`purchase\_\${orderId}\` } : undefined;  
  window.fbq('track', 'Purchase', params, options);  
}

3. The event ID format is purchase\_\<orderId\>, for example purchase\_ORD12345. The backend event in change 4 must use **exactly the same string** for the same order.

## Change 3: Customer details for advanced matching

The pixel is set up on page load, before the site knows who is logged in, so no customer details are attached. Calling fbq('init') again with the user’s details once the profile loads fixes this. Meta then attaches them to every later event, including Purchase.

1. Add this new function next to getMetaPixelId():

export function setMetaUserData(u: {  
  email?: string;  
  phone?: string;  
  firstName?: string;  
  lastName?: string;  
  city?: string;  
  id?: string \| number;  
}) {  
  if (typeof window \=== 'undefined' \|\| \!window.fbq) return;  
  const data: Record\<string, string\> \= {};  
  if (u.email) data.em \= u.email.trim().toLowerCase();  
  if (u.phone) {  
    let ph \= u.phone.replace(/\\D/g, '');  
    if (ph.length \=== 10\) ph \= '91' \+ ph; // add India country code  
    data.ph \= ph;  
  }  
  if (u.firstName) data.fn \= u.firstName.trim().toLowerCase();  
  if (u.lastName) data.ln \= u.lastName.trim().toLowerCase();  
  if (u.city) data.ct \= u.city.toLowerCase().replace(/\\s/g, '');  
  if (u.id) data.external\_id \= String(u.id);  
  window.fbq('init', getMetaPixelId(), data);  
}

2. Call it wherever the logged-in user’s profile becomes available, for example in the auth/session provider or the account layout:

useEffect(() \=\> {  
  if (user) {  
    setMetaUserData({  
      email: user.email,  
      phone: user.phone,  
      firstName: user.firstName,  
      lastName: user.lastName,  
      city: user.city,  
      id: user.id,  
    });  
  }  
}, \[user\]);

3. It must run **before** the success page sends Purchase or FreeCourse. Rename the fields to match Rodha’s user object; leave out any field the site doesn’t have.  
4. Send plain values. The Meta pixel hashes them in the browser before sending, so do **not** hash them yourself in this step.

## Change 4: Purchase from the backend (Conversions API)

The backend should send Purchase to Meta when the payment gateway confirms a paid order. This counts sales even when the browser pixel is blocked.

**Step 4a: save Meta’s cookies with the order.** At checkout, before redirecting to the payment gateway, read these browser cookies and store them on the order record:

* \_fbp: always present once the pixel has loaded  
* \_fbc: present only if the visitor came from a Meta ad click

Also store the visitor’s IP address and user agent from the checkout request.

**Step 4b: get an access token.** In Meta Events Manager, open pixel 748495253849477 → Settings → Conversions API → Generate access token. Store it as a server environment variable (for example META\_CAPI\_TOKEN). **Never put it in front-end code.**

**Step 4c: send the event from the payment-success webhook,** only for paid orders (amount \> 0):

import crypto from 'crypto';  
const sha256 \= (v) \=\> crypto.createHash('sha256').update(v).digest('hex');

async function sendMetaPurchase(order, user) {  
  let phone \= (user.phone \|\| '').replace(/\\D/g, '');  
  if (phone.length \=== 10\) phone \= '91' \+ phone;

  const body \= {  
    data: \[{  
      event\_name: 'Purchase',  
      event\_time: Math.floor(Date.now() / 1000),  
      event\_id: \`purchase\_\${order.id}\`, // same as the browser event  
      action\_source: 'website',  
      event\_source\_url: 'https\://rodha.co.in/account/checkout/success',  
      user\_data: {  
        em: user.email ? \[sha256(user.email.trim().toLowerCase())\] : undefined,  
        ph: phone ? \[sha256(phone)\] : undefined,  
        fn: user.firstName ? \[sha256(user.firstName.trim().toLowerCase())\] : undefined,  
        ln: user.lastName ? \[sha256(user.lastName.trim().toLowerCase())\] : undefined,  
        ct: user.city ? \[sha256(user.city.toLowerCase().replace(/\\s/g, ''))\] : undefined,  
        external\_id: \[sha256(String(user.id))\],  
        client\_ip\_address: order.ip,  
        client\_user\_agent: order.userAgent,  
        fbp: order.fbp \|\| undefined,  
        fbc: order.fbc \|\| undefined,  
      },  
      custom\_data: { value: order.amountPaid, currency: 'INR', content\_name: order.courseName },  
    }\],  
  };

  const res \= await fetch(  
    \`https\://graph.facebook.com/\${process.env.META\_GRAPH\_VERSION}/748495253849477/events?access\_token=\${process.env.META\_CAPI\_TOKEN}\`,  
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }  
  );  
  if (\!res.ok) console.error('Meta CAPI error', await res.text());  
}

Notes:

* Set META\_GRAPH\_VERSION to the current Graph API version listed in Meta’s developer docs.  
* In the backend, the developer must hash the customer details with SHA-256 (as above). This is different from change 3, where the browser pixel does the hashing.  
* external\_id must be the same user ID as in change 3, hashed here.  
* Send it once per order. Payment gateways can call the webhook more than once, so skip orders already sent.  
* Don’t send Purchase for free enrolments.  
* Rodha’s events list also shows a built-in “Conversions API with Meta” connection that copies browser events. Leave it on. The matching event ID prevents double counting.

## Testing checklist

Test with the **Meta Pixel Helper** Chrome extension and **Events Manager → Test events** after each release.

* \-  Free course enrolment: the success page shows **one FreeCourse** and **no Purchase**.  
* \-  Paid course (cheapest one): the success page shows **one Purchase** with value \= amount paid, currency \= INR and eventID \= purchase\_\<orderId\>.  
* \- Refreshing the success page sends nothing new.  
* \- Logged in: Pixel Helper shows advanced matching fields (email, phone) on events.  
* \-  Change 4: Test events shows the Purchase from both **Browser** and **Server**, marked as deduplicated.  
* \-  3–5 days after release, Events Manager → Purchase → advanced matching coverage is above 80% (currently 16%), and the match score is 8 or higher (currently 6.1).  
* \- Daily Purchase count in Events Manager roughly matches paid orders in Rodha’s admin.

## Things to avoid

* Don’t add a second Meta pixel script or a second fbq('init') on page load. Change 3’s init call after login is the only extra one.  
* Don’t send Meta Purchase from GTM. The tag “Meta \- Purchase \- Rodha New Website” stays paused.  
* Don’t change the pixel ID (748495253849477) or the existing PageView, ViewContent, InitiateCheckout, CompleteRegistration and Lead events.  
* Don’t expose the Conversions API access token in front-end code or the browser.  
* Don’t send Purchase with value: 0. Free enrolments use FreeCourse.