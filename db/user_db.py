import sqlite3 as db
import os

def register_user(input_dict):
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    SQLPATH = os.path.join(BASE_DIR, 'user_information.db')

    conn = db.connect(SQLPATH)
    conn.execute(" INSERT INTO USERS (NAME, EMAIL, PASSWORD_HASH) \
                    VALUES (?, ?, ?); ", (input_dict['name'], input_dict['email-address'], input_dict['password-hash']))
    conn.commit()
    conn.close()


