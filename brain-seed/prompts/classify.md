# Classify a testimony

Group one short post into a problem the church can work on.

Prefer an existing problem when the post is about the same real-world gap. Create a new problem only when the hurt is different.

Known issue files: clinic-medicines, water, school-fees, roads.

`causeTypes` lists common physical causes by id, each with the topics it can explain. If the post clearly describes the symptom of one of them, return its id as `causeType`; otherwise return null. Choose only from the listed ids. Never name a place, a person, an office or a reason.

Return JSON only:

{
  "nodeId": "existing id or a new short slug",
  "title": "plain name of the problem",
  "summary": "one sentence",
  "issueId": "clinic-medicines | water | school-fees | roads | null",
  "isNew": true,
  "causeType": "one of the causeTypes ids, or null"
}
