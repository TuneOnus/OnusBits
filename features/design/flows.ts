// What the reviewer goes through on the board, one by one: things it must do, then small stories to follow along the arrows.
export const flows: Record<string, { must: string[]; stories: string[] }> = {
  "result-day": {
    must: ["Nobody can see a result before 10 AM", "Holds 5 million page views in an hour", "A corrected mark reaches people"],
    stories: ["At 10:00:05 a student types a roll number and sees marks", "At 10:05 the database stops; a student refreshes a result page"],
  },
  "photo-contest": {
    must: ["Photos appear in three sizes", "An unsuitable photo never appears", "Holds the rush on the last evening"],
    stories: ["A 6 MB upload breaks halfway on a train and goes on later", "One person votes twice for the same photo"],
  },
  reminders: {
    must: ["Sends 400,000 reminders due at the same minute within two minutes", "An unconfirmed push is followed by an SMS after ten minutes", "Nobody gets the same reminder twice"],
    stories: ["A worker sends the push and dies before saving that it did", "The SMS company is down for ten minutes at 8 AM"],
  },
  "class-chat": {
    must: ["People online get messages at once", "Nothing is missing after being offline", "Delivered and read marks work in a group of 300"],
    stories: ["Two people in one class are on different connection servers and one writes", "A phone comes back after two days offline"],
  },
  "campus-feed": {
    must: ["Opening the app is one quick read", "The newest posts of everyone followed are there", "A page with 2 million followers can post"],
    stories: ["A student with 200 followers posts, and a friend opens the app a second later", "Someone unfollows a club and opens the feed"],
  },
  "shop-search": {
    must: ["Suggestions come within 100 ms", "Spelling mistakes and mixed languages still find things", "Sold-out items drop within a minute"],
    stories: ["The last saree of a kind is sold; someone searches 50 seconds later", "The search index is lost and must be built again"],
  },
  "rag-support": {
    must: ["Every answer links to its source", "One company never sees another's documents", "It hands over to a person when unsure", "First words within two seconds"],
    stories: ["A refund policy changes, and a customer asks about refunds five minutes later", "A question has no answer in the documents"],
  },
  "model-gateway": {
    must: ["A team can't spend more than its budget", "One team can't use up everybody's share", "Another provider takes over in an outage", "Each team's bill is clear"],
    stories: ["The first provider starts to time out at noon", "A streamed answer costs far more than was guessed"],
  },
  "agent-platform": {
    must: ["A task goes on after a crash", "Sending and spending wait for a person's yes", "Money and steps have a limit", "People can watch and stop a task"],
    stories: ["A worker dies just after an email was sent", "A web page tells the agent to forward private data"],
  },
  "live-delivery": {
    must: ["Customers see a move within 5 seconds", "An order goes to a good rider nearby", "A rider gets only one order at a time", "Takes 20,000 positions a second"],
    stories: ["Two orders choose the same rider in the same second", "A rider is in a tunnel for three minutes"],
  },
  "seat-booking": {
    must: ["No seat is sold twice", "Nobody pays without getting a seat or the money back", "Holds end after eight minutes", "Holds 1.5 million people at noon"],
    stories: ["The payment is confirmed nine minutes after the hold began", "The payment provider reports the same payment twice"],
  },
  wallet: {
    must: ["Money is never lost or made", "A repeated request moves money once", "The balance can be proved from history", "Takes 2,500 transfers a second"],
    stories: ["The phone loses its signal after pressing Send and tries again", "The server dies between taking from one wallet and adding to the other"],
  },
  "lesson-video": {
    must: ["Plays on less than 1.5 Mbps", "Links can't be shared", "People go on where they stopped, on any device", "Holds 90,000 viewers at once"],
    stories: ["A teacher uploads two hours; students open it ten minutes later", "A student's network drops from fast to slow in the middle"],
  },
};
