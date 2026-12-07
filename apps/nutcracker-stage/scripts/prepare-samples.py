import os,re,subprocess,glob,json
# 사용법: VSCO-2-CE 폴더 안에서  python3 ../nutcracker-stage/scripts/prepare-samples.py <출력폴더>
import sys
SRC='.'; OUT=sys.argv[1] if len(sys.argv)>1 else 'public/samples'
def peak(p):
    r=subprocess.run(['ffmpeg','-i',p,'-af','volumedetect','-f','null','-'],capture_output=True,text=True)
    return float(re.search(r'max_volume: ([-0-9.]+)',r.stderr).group(1))
def shift(note,octs):
    m=re.match(r'([A-G]#?)(\d)',note); return f"{m.group(1)}{int(m.group(2))+octs}"
jobs=[ # (glob, regex for note, inst, octave shift, max seconds, gain dB)
 ('Strings/Violin Section/Pizz/*_v2_rr1.wav', r'Pizz_([A-G]#?\d)', 'violin-pizz',1,1.6,0),
 ('Strings/Cello Section/pizzT/*_v2_RR1.wav', r'pizzT_([A-G]#?\d)', 'cello-pizz',1,2.0,0),
 ('Strings/Violin Section/susVib/*_v1.wav', r'susVib_([A-G]#?\d)', 'violin-legato',1,6,0),
 ('Strings/Cello Section/susvib/*_v1_1.wav', r'susvib_([A-G]#?\d)', 'cello-legato',1,6,0),
 ('Brass/F Horn/sus/*.wav', r'sus_([A-G]#?\d)', 'horn',1,6,0),
 ('Strings/Harp/*.wav', r'Harp_([A-G]#?\d)', 'harp',0,4,0),
 ('Percussion/Glock/*.wav', r'medium_([A-G]#?\d)', 'celesta',1,2.5,0),  # 첼레스타 대신: 글로켄슈필을 부드럽게 (아래 lowpass)
]
manifest={}
for g,rx,inst,sh,dur,gain in jobs:
    os.makedirs(f'{OUT}/{inst}',exist_ok=True); manifest[inst]=[]
    for p in sorted(glob.glob(g)):
        n=shift(re.search(rx,p).group(1),sh); fn=n.replace('#','s')+'.mp3'
        if (inst=='harp' and n in ('E1','G1','B1')) or (inst=='celesta' and n=='C8'): continue  # 너무 작게 녹음되어 제외
        fade=0.15 if dur<3 else 0.8
        lp='treble=g=-7:f=5000,' if inst=='celesta' else ''  # 첼레스타처럼 쨍한 고음을 부드럽게
        af=lp+f"silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{dur},afade=t=out:st={dur-fade}:d={fade},volume={-3-peak(p)}dB"
        subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ac','1','-ar','44100','-af',af,'-b:a','96k',f'{OUT}/{inst}/{fn}'],check=True)
        manifest[inst].append(n)
os.makedirs(f'{OUT}/perc',exist_ok=True)
for src,name,dur in [('Percussion/BDrumNewhit_v6_rr1_Sum.wav','kick-strong',1.2),('Percussion/BDrumNewhit_v3_rr1_Sum.wav','kick-soft',1.2),('Percussion/Tamb1-Hit_v2_rr1_Sum.wav','tamb-strong',0.8),('Percussion/Tamb1-Hit_v1_rr1_Sum.wav','tamb-soft',0.8),('Percussion/Tamb1-Hit_v2_rr2_Sum.wav','tamb-hit2',0.8),('Percussion/Tamb1-Shake_v1_rr1_Sum.wav','tamb-shake',1.0),('Percussion/Triangle3-Hit_v2_rr1_Sum.wav','triangle',3.0),('Percussion/Triangle6-Hit_v2_rr1_Sum.wav','triangle-high',3.0)]:
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-ac','1','-ar','44100','-af',f"silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:{dur},afade=t=out:st={dur-0.2}:d=0.2,volume={-3-peak(src)}dB",'-b:a','96k',f'{OUT}/perc/{name}.mp3'],check=True)
print(json.dumps(manifest))
