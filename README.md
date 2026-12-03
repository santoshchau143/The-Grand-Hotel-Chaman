# The Grand Hotel Chaman

A Next.js and JavaScript booking site for The Grand Hotel Chaman in Basti, Uttar Pradesh. Visitors can browse rooms and send event enquiries. Guests create an account or sign in before booking, choose Razorpay or pay at reception, and view their reservations and receipts at `/my-bookings`. Staff manage inventory, bookings, payments and enquiries from a separate dashboard.

Bookings made before guest accounts were introduced remain available to staff and through their original receipt links. Bookings made while signed in appear in that guest's history.

## Sign in by email or mobile number

Guests register with an email address and a unique 10-digit Indian mobile number. Both guest and staff sign-in accept the email address or mobile number and the account password. **Profile** shows the guest's contact details, recent bookings, and sign-out. Existing guests can add a mobile number under **Profile → Add mobile number**. Existing staff can add theirs under **Admin → Account** after signing in with email.

## Guest password recovery

New and reset guest passwords are 6 to 12 characters. Existing passwords continue to work. Guests choose **Forgot password?**, enter their email address or verified mobile number, and verify the one-time code before setting a new password. To enable SMS recovery, guests verify their mobile number under **My bookings → Account phone → SMS recovery**.

- For email delivery, set `RESEND_API_KEY` and `RECOVERY_EMAIL_FROM` to an authorized sender on your Resend account. [Resend send-email documentation](https://resend.com/docs/api-reference/emails/send-email)
- For SMS delivery, set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_MESSAGING_SERVICE_SID`. Configure the service and sender for OTP delivery to Indian mobile numbers. [Twilio Messages documentation](https://www.twilio.com/docs/messaging/api/message-resource)

Set these variables in `.env.local` for local testing or in the deployment environment. Configure either channel independently. Recovery codes expire after 10 minutes, with five guesses per code. Completing a reset signs out the guest's existing sessions.

## Run locally

1. Install Node.js 22 or later. Use a MongoDB Atlas database or a local MongoDB replica set.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `MONGODB_URI` and `JWT_SECRET` (at least 32 random characters). Set `ADMIN_EMAIL`, `ADMIN_PHONE` (an Indian mobile number), and `ADMIN_PASSWORD` (12–72 bytes) when creating the first staff account. Generate a local signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm run seed` to create indexes and the first staff account. For a local demo, use `npm run seed -- --demo-rooms` to add sample AC and Non-AC rooms. Sample inventory can accept counter requests only.
5. Run `npm run dev` and open `http://localhost:3000`. Staff sign in at `/admin/login`. Add the hotel's actual room numbers, rates, capacities and photos in **Rooms** before accepting real reservations.

A replica set is required because reserving a room and updating the payment record use MongoDB transactions. For a fresh local test replica set, run `mongod --replSet hoteldev --port 27028 --bind_ip localhost --dbpath <existing-empty-data-directory>`, then run `mongosh --port 27028 --eval "rs.initiate()"` once. Use `mongodb://localhost:27028/grand_hotel_chaman?replicaSet=hoteldev&directConnection=true` as your local URI.

## Razorpay

- Begin with Razorpay Test Mode. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and a separate `RAZORPAY_WEBHOOK_SECRET`.
- Enable automatic capture and the supported UPI and Net Banking methods in the Razorpay dashboard. Point a webhook at `https://<host>/api/payment/webhook` and subscribe to `payment.captured` and `payment.failed`. Use the same webhook secret as the application.
- Test both methods, failure and retry, and receipt refresh before replacing test credentials with live credentials. Check the account's enabled methods and activation status before taking live payments.
- Online checkout reserves the room for 15 minutes. The server uses the saved room rate, verifies Razorpay signatures and checks the captured amount, currency and method before confirming. A late capture can confirm only while the room is still available for the requested dates. Otherwise the dashboard flags a refund as required.
- A pending counter request or a confirmed booking removes its room number from the booking list for all dates. Staff can cancel a pending request or use **Mark room not booked** on a confirmed booking to release the room. Releasing a room preserves the booking and payment history. For paid cancellations, complete the refund in Razorpay or at reception, then use **Record completed refund** to update the booking.

[Razorpay Web Standard Checkout documentation](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps)

## Deploy to Vercel

Import the repository as a Next.js project. Configure the environment variables from `.env.example` for the deployment, using a MongoDB Atlas replica set. Seed the target database locally before opening the site to guests. Keep the bootstrap admin password in the local seeding environment only. Configure the Razorpay webhook against the final HTTPS URL. Optionally set `NEXT_PUBLIC_WHATSAPP_NUMBER` to the hotel's WhatsApp number in international format without a plus sign.

Run `npm run lint` and `npm run build` before deploying. Key flows to verify are unique room numbers, room availability before and after staff release, pending counter booking approval, payment status, event enquiry, and unauthorized access to the staff area.

[Next.js deployment documentation](https://nextjs.org/docs/app/getting-started/deploying)

The site uses the hotel photographs supplied with the project. Verify the room-type photo assignments, WhatsApp number and inventory before going live.
