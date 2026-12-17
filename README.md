# Point Taken! 🃏

“It's a one-line change.”

Everyone flips their cards. **3**, **5**, **8**, and **who's telling the database?**

Point Taken! adds a wild card to Targetprocess planning poker. Type any text, number, or emoji and send it as your vote. Perfect for that moment in refinement when you know exactly how you feel about a story and Fibonacci has let you down.

## A few cards missing from the deck

| Your vote | What the team hears |
| --- | --- |
| `5 ± a meeting` | We still need a decision from Design. |
| `🧅` | Every time we look, there's another layer. |
| `1 on Friday, 13 on Monday` | Let's check the deployment calendar. |
| `404` | Acceptance criteria not found. |

## Deal me in

1. Clone this repo or download and unzip it.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open or reload a Targetprocess estimation session on `*.tpondemand.com`.
5. Type your vote in the **Point Taken!** panel at the bottom right and press **Enter** or click **Vote**.

This sends a real vote using your signed-in session. Chrome remembers your last successful entry locally, so give it a glance before hitting Enter again.

If the panel says it hasn't picked up your session token yet, reload the page and try again.

## Point Taken! in action

The screenshot shows the panel labeled **Custom vote**. In the current version, look for **Point Taken!** in the same spot.

<img src="docs/custom-vote.png" width="620" alt="Targetprocess planning poker with a custom vote typed in the bottom-right panel, ready to submit with the Vote button.">

Get the laugh, talk through the unknowns, then pick a number the team can plan around.
