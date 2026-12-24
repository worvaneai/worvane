# Going live

## Every day

A push to `main` goes live on Vercel in about two minutes. There is no second environment that differs from it, so tests run before the push and not after.

After a push: open the page that changed, and look for new problems on the owner page.

## The closed door

Until `OPEN` is `yes`, visitors see one line. People with the link `/in/DOOR` get a cookie and see everything. [`proxy.ts`](../proxy.ts) decides that, and it leaves open what has a check of its own: Telegram, Discord, public sites and pictures.

It also sends the first address, `worvane.vercel.app`, to the real one.

## The database

Tables are described once, in [`lib/core/db.ts`](../lib/core/db.ts), with statements that can run again. The first server after a change of the text brings the database up to date. Add columns, and do not rename or drop one in the same push that stops using it: the old version is still answering for a moment.

## Before opening

- [ ] `OWNER` opens `/app/owner`, and nothing there is red
- [ ] AI credit is filled up
- [ ] A real payment of $5 came in, credit was bought, and the rest reached the treasury
- [ ] A computer was made, used and switched off by a real account
- [ ] Contact on the Help page
- [ ] Terms and Privacy say who runs this, and a lawyer has read them
- [ ] The lasting image is built. The first one expires on 29 December 2026
- [ ] `OPEN=yes`, then deploy

## When something breaks

Every problem on the server becomes a line on the owner page and a message to the owner, once, without keys or addresses in it. [`lib/core/alarm.ts`](../lib/core/alarm.ts) does that.

To go back, promote the last good deployment in Vercel. The database can stay as it is, because of the rule above.

To stop the spending without closing the site, set the daily limit on the owner page to 0.
