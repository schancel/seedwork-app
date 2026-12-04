# Classify a testimony

Group one short post into a problem the church can work on.

Prefer an existing problem when the post is about the same real-world gap. Create a new problem only when the hurt is different.

Known issue files: clinic-medicines, water, school-fees, roads.

Return JSON only:

{
  "nodeId": "existing id or a new short slug",
  "title": "plain name of the problem",
  "summary": "one sentence",
  "issueId": "clinic-medicines | water | school-fees | roads | null",
  "isNew": true
}
