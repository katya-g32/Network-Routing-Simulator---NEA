import sqlite3 as db

from sqlalchemy import sql

conn = db.connect('user_information.db')

create_user_table_query = (''' CREATE TABLE IF NOT EXISTS USERS
                               (ID              INTEGER       PRIMARY KEY,
                                NAME            TEXT          NOT NULL,
                                EMAIL           TEXT          NOT NULL UNIQUE,
                                PASSWORD_HASH   TEXT          NOT NULL,
                                TIME_CREATED    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
                               );''')

conn.execute(create_user_table_query)

create_file_table_query = (''' CREATE TABLE IF NOT EXISTS FILES
                                 (FILE_ID         INTEGER       PRIMARY KEY,
                                  USER_ID         INTEGER       NOT NULL,
                                  FILENAME        TEXT          NOT NULL,
                                  GRAPH_DATA      TEXT          NOT NULL,
                                  TIME_UPLOADED   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
                                  FOREIGN KEY (USER_ID) REFERENCES USERS(ID)
                                 );''')

conn.execute(create_file_table_query)

conn.close()
print("database created successfully")


