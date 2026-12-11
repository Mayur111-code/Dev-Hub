import User from "../model/User.js";
import createNotification from "./createNotification.js";

const handlePattern = /@([a-z0-9._-]{2,30})/gi;

export async function notifyMentions({
  text = "",
  sender,
  postId = null,
  projectId = null,
  questionId = null,
}) {
  const handles = [...new Set([...text.matchAll(handlePattern)].map((match) => match[1].toLowerCase()))];
  if (!handles.length || !sender) return;

  const users = await User.find({ username: { $in: handles } })
    .select("_id")
    .lean();

  await Promise.all(
    users.map((user) =>
      createNotification({
        user: user._id,
        sender,
        type: "mention",
        postId,
        projectId,
        questionId,
      })
    )
  );
}
