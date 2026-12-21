"""Run in a folder with the CSV files from data.gov.lv, writes houses.tsv and gone.tsv for build_data.py.
Files: aw_eka.csv, aw_pagasts.csv, aw_novads.csv, aw_pilseta.csv, aw_ciems.csv (dataset varis-atvertie-dati)
and dzestas.csv (dataset dzesto-adresu-koordinatas). Both datasets: Valsts zemes dienests, CC BY 4.0."""
import csv, io, re

def rd(f, d=','):
    return csv.DictReader(io.open(f, encoding='utf-8-sig', newline=''), delimiter=d)

places = {}
for f in ('aw_pagasts.csv', 'aw_novads.csv', 'aw_pilseta.csv', 'aw_ciems.csv'):
    for r in rd(f):
        places[r['KODS']] = (r['NOSAUKUMS'], r['TIPS_CD'], r['VKUR_CD'])
number = re.compile(r'^\d+\s*[A-Za-z]?(\s*k-\d+.*)?$')
with io.open('houses.tsv', 'w', encoding='utf-8', newline='\n') as out:
    for r in rd('aw_eka.csv'):
        # 107 = the address hangs on a street, so the house has a number
        if r['STATUSS'] != 'EKS' or not r['DD_N'] or r['TIPS_CD'] != '108' or r['VKUR_TIPS'] == '107':
            continue
        name = r['NOSAUKUMS'].strip()
        if not name or number.match(name):
            continue
        code, parish = r['VKUR_CD'], ''
        for _ in range(5):
            p = places.get(code)
            if not p:
                break
            if p[1] in ('104', '105'):  # town or parish
                parish = p[0]
                break
            code = p[2]
        out.write('\t'.join((name, parish, r['DD_N'], r['DD_E'], r['DAT_SAK'][:4], r['FOR_BUILD'])) + '\n')
with io.open('gone.tsv', 'w', encoding='utf-8', newline='\n') as out:
    for r in rd('dzestas.csv', ';'):
        m = re.match(r'^"([^"]+)", (.*)$', r['Std'])
        if m:
            out.write('\t'.join((m.group(1), m.group(2), r['KoordX'], r['KoordY'], r['Date'])) + '\n')
