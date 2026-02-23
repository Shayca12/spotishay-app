from pymongo import MongoClient

_client = None
_db = None


def init_db(uri, db_name="spotishay"):
    global _client, _db
    _client = MongoClient(uri)
    _db = _client[db_name]
    return _db


def get_db():
    return _db


def close_db():
    global _client, _db
    if _client:
        _client.close()
    _client = None
    _db = None
