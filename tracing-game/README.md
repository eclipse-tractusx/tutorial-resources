# Tracing Game — Player Manual

You are one company in a supply chain. Somewhere upstream of you a part is
defective, and the product built from it has been announced as faulty. Your job
is to help walk the fault upstream: investigate the product you are handed,
decide, and either pass the trace on to your supplier or admit that the defect
is yours.

The round ends when the company that introduced the defect admits it with the
secret code it received. The team wins together, against the clock.

This repository is the **developer way to play**: the guide, the endpoint
reference and a ready-made Bruno collection. You do not need the source code of
the game. The same game exists as a business UI, where buttons hide the calls.

# How To Play

## What you were handed

At the hand-out you received:

| Item | Meaning |
| --- | --- |
| A stack URL | Your company's player stack — the inbox you work from. It opens the frontend; the Bruno environment adds `/api/v2/company` to it as `base_url` |
| A company code and name | Who you are in this round; the name is what other companies see on an item |
| A company token | Your round-scoped login. Keep it in your environment file |
| A company plate / sheet | Name, code, the part you make, your seat, your connector pair and your company token. The token, `Your connector` and `Management key` are printed in text for the developer track; the QR encodes the plate page only, never the token or the key |

Nobody else can act as your company: the token is bound to your seat and this
round, and it dies when the round ends. Your plate prints it so the developer
track can paste it; the frontend keeps it behind the "open my company" link.

## Two ways to play

| Track | You use | Start at |
| --- | --- | --- |
| Business | The player frontend — buttons only, no calls | `player-frontend/README.md` |
| Developer / partner | Bruno against your own stack, optionally over your own EDC connector | `bruno/README.md` |

Both tracks play the identical rules. The frontend hides the calls; Bruno shows
them. Pick one and stay with it — mixing tracks in one turn is the most common
way to lose a token.

## Layout

```
README.md                  this file
bruno/                     the collection; its README has the playing guide
```
