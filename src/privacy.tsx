import { Brand } from "./ui";
export function Privacy() {
  return (
    <main className="wrap stack policy">
      <Brand />
      <h1>How your data is used</h1>
      <p>
        LifeSync is a private five-person wellness pilot. Use test records
        during this evaluation. LifeSync doesn’t provide medical advice.
      </p>
      <h2>Account access</h2>
      <p>
        Private signup uses a username and password. The authentication service
        stores a username-based internal address with no inbox. Save your login
        and contact the organiser for password resets. Keep your invitation
        private.
      </p>
      <h2>Connected activity</h2>
      <p>
        Connecting Google Health is optional. We request read-only activity and
        fitness access to retrieve daily step counts, distance and active
        minutes for your private tracking and comparisons. We store daily totals
        and the server-side refresh token with Supabase. We do not sell this
        information, use it for ads, send it to an AI service or use it for
        rewards.
      </p>
      <p>
        LifeSync’s use of information received from the Google Health API
        adheres to the Google Health API Developer and User Data Policy,
        including its Limited Use requirements.
      </p>
      <h2>Access and retention</h2>
      <p>
        Other members have no access to your journal. The company dashboard
        shows names, activity dates for manual logs, plan details, receipts and
        challenge aliases. Project operators have technical access to stored
        records. Entries stay until removed. Disconnect Google in Profile to
        delete the imported totals and local connection. Also manage access in
        your Google account. A new sync can restore dates still present at the
        source.
      </p>
      <p>
        Profile → Delete my data erases the journal, preferences, connected
        records and awards. De-identified financial records are retained. Ask
        your pilot organiser to delete your sign-in identity or for help with
        data requests.
      </p>
      <h2>Optional features</h2>
      <p>
        Coaching suggestions and meal calculations run in your browser. Saved
        sessions, meal portions and routines sync to your account. Family
        members see your challenge nickname, daily check-in status and weekly
        total. Keep your invitation code private. Leaving removes your
        check-ins. The owner can close the challenge for everyone.
      </p>
      <p>
        Admins see reward claims and delivery references. Avoid putting personal
        or payment details in references. Test checkouts use Razorpay in test
        mode only. Test subscription identifiers remain until the Auth account
        is deleted.
      </p>
      <p>
        If you opt in and the sender is enabled, Resend processes your address
        and the message, including goal completion counts from manual logs for
        digests. Turn off email in Settings at any time. Imported activity and
        journal text are excluded.
      </p>
      <h2>Food and supplements</h2>
      <p>
        Your foods, recipes, meal plans, targets, supplement routines and
        check-ins sync with your private account. They are included in your
        personal export. Removing a routine keeps its past check-ins. Remove a
        day to erase that day's entries, or delete your profile data to clear
        the full collection. Nutrition estimates and preference filters cannot
        verify ingredients or allergies. LifeSync does not prescribe supplements
        or check interactions.
      </p>
      <h2>Your browser</h2>
      <p>
        Sessions and theme choices persist in this browser. Pending offline
        edits are encrypted using a device-stored browser key and removed on
        successful sync. Browser storage can be cleared or evicted. Use a
        trusted device, sync before signing out and avoid shared profiles. Voice
        input may use your browser provider. Push is opt-in and sends a generic
        reminder through your browser’s push service.
      </p>
      <a className="link" href="/app#profile">
        Back to profile
      </a>
    </main>
  );
}
