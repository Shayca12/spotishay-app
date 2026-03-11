import datetime


def serialize_doc(doc):
    if doc is None:
        return None
    doc = dict(doc)
    if "_id" in doc:
        doc["id"] = str(doc.pop("_id"))
    for key, value in doc.items():
        if isinstance(value, datetime.datetime):
            # Always use Z suffix for UTC datetimes
            iso = value.isoformat()
            if iso.endswith("+00:00"):
                iso = iso[:-6]
            doc[key] = iso + "Z"
    return doc


def serialize_docs(docs):
    return [serialize_doc(doc) for doc in docs]
