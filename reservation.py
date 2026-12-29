"""Independent SQLite race test. No files, connected services, schedules or messages."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
import sqlite3, time, json

NAME='file:lastcheck-demo?mode=memory&cache=shared'
def connect():
    return sqlite3.connect(NAME,uri=True,timeout=1,isolation_level=None)
def reserve(case,barrier):
    conn=connect()
    try:
        barrier.wait(timeout=10)
        deadline=time.monotonic()+6
        while True:
            try:
                conn.execute('BEGIN IMMEDIATE')
                try:
                    inserted=conn.execute('''INSERT OR IGNORE INTO reservations
                        SELECT org,place,quote,rev,1 FROM live_quote
                        WHERE org=? AND place=? AND quote=? AND rev=?
                        AND contact_allowed=1 AND has_reply=0 AND booked=0 AND status='awaiting' ''',case).rowcount
                    conn.execute('COMMIT')
                    return inserted
                except BaseException:
                    conn.rollback()
                    raise
            except sqlite3.OperationalError as e:
                if 'locked' not in str(e) or time.monotonic()>deadline:raise
                time.sleep(.003)
    finally:conn.close()
def trial():
    c=connect()
    try:
        c.executescript('''
        CREATE TABLE live_quote(org TEXT,place TEXT,quote TEXT,rev INTEGER,contact_allowed INTEGER,has_reply INTEGER,booked INTEGER,status TEXT,
          PRIMARY KEY(org,place,quote));
        CREATE TABLE reservations(org TEXT,place TEXT,quote TEXT,rev INTEGER,stage INTEGER,PRIMARY KEY(org,place,quote,rev,stage));
        ''')
        ticket=('Demo','West','Q-184',2)
        c.executemany('INSERT INTO live_quote VALUES(?,?,?,?,1,0,0,?)',[
            (*ticket,'awaiting'),('Demo','West','Q-191',2,'awaiting'),('Demo','East','Q-184',2,'awaiting'),
            ('Demo','East','Q-203',2,'awaiting')])
        def race(row):
            g=Barrier(8)
            with ThreadPoolExecutor(8) as p:
                futures=[p.submit(reserve,row,g) for _ in range(8)]
                return sum(f.result() for f in futures)
        first=race(ticket)
        again=race(ticket)
        c.execute("UPDATE live_quote SET has_reply=1 WHERE quote='Q-191'")
        stopped=race(('Demo','West','Q-191',2))
        separate=race(('Demo','East','Q-184',2))
        c.execute("UPDATE live_quote SET rev=3 WHERE quote='Q-203'")
        old=race(('Demo','East','Q-203',2))
        assert (first,again,stopped,separate,old)==(1,0,0,1,0)
        assert c.execute('SELECT count(*) FROM reservations').fetchone()==(2,)
        return dict(workers=8,first=first,retry=again,replied=stopped,other_location=separate,obsolete=old,external_sends=0)
    finally:c.close()
if __name__=='__main__':
    rows=[trial() for _ in range(10)]
    assert len({tuple(r.items()) for r in rows})==1
    print(json.dumps({'rounds':len(rows),'results_per_round':rows[0]}))
