#!/usr/bin/env bash
# Encode .media-src/ (see scripts/fetch-media.sh) into public/media/ for src/lib/media.ts.
# Cut points were picked from contact sheets; the reasons are in
# .superpowers/sdd/2026-12-20-astro-drop1/task-2-report.md. Needs ffmpeg (libx264) and cwebp.
set -euo pipefail
cd "$(dirname "$0")/.."
S=.media-src O=public/media
mkdir -p $O/v $O/clips $O/p $O/img
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

ff() { ffmpeg -hide_banner -loglevel error -nostdin -y "$@"; }
X264=(-c:v libx264 -profile:v high -pix_fmt yuv420p -preset slow -x264-params aq-mode=3 -movflags +faststart)
MI="minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" # only used on near-still moments

# cut <out.mp4> <crf> (<src> <from> <to> <filter>)...
# Joins frame ranges [from,to) in the order given and retimes them to 24 fps. Every source frame is kept,
# so 30 fps footage plays at 0.8x: a gentle slow-down with no invented frames, which also stretches
# the source's very short shots. Muted.
cut() {
  local out=$1 crf=$2 ins=() fg="" cat="" n=0
  shift 2
  while (($#)); do
    ins+=(-i "$1")
    fg+="[$n:v]trim=start_frame=$2:end_frame=$3,setpts=N/24/TB,$4,setsar=1[c$n];"
    cat+="[c$n]"
    n=$((n + 1))
    shift 4
  done
  ff "${ins[@]}" -filter_complex "${fg}${cat}concat=n=$n:v=1:a=0[v]" -map "[v]" -an -r 24 "${X264[@]}" -crf "$crf" "$out"
}

# webp <in> <ffmpeg -vf> <out.webp> [quality]: one frame or image, through ffmpeg (crop/scale), into WebP.
webp() { ff -i "$1" -frames:v 1 -vf "$2" "$TMP/f.png" && cwebp -quiet -q "${4:-80}" -m 6 "$TMP/f.png" -o "$3"; }
# Clip posters are the clip's first frame, so nothing jumps when playback starts.
poster() { webp "$O/clips/$1.mp4" null "$O/p/$1.webp" 78; }

M=$S/occ/hero-montage.mp4
DTWR=$S/v/DTWrMlnkzii.mp4
# The montage is anamorphic: each full 9:16 portrait frame is squeezed into 1080x1080. Scaling to 9:16
# restores it; a square crop of the montage is a 9:16 crop of the real frame; a 1080x608 band is a real square.
P="scale=540:960:flags=lanczos"
band() { echo "crop=1080:608:0:$1,scale=1080:1080:flags=lanczos"; }

# --- Hero: six clean shots, hard cuts, 12.6 s. The last shot (warm, people) cuts back to the first
# (dark, neon robot) like any other cut, so the loop has no seam. <from> <to> <square band top>
HERO=(433 492 236  1863 1899 260  608 663 240  1124 1170 0  2478 2534 150  3105 3155 180)
sq=() pt=()
for ((i = 0; i < ${#HERO[@]}; i += 3)); do
  sq+=("$M" "${HERO[i]}" "${HERO[i + 1]}" "$(band "${HERO[i + 2]}")")
  pt+=("$M" "${HERO[i]}" "${HERO[i + 1]}" "scale=608:1080:flags=lanczos")
done
cut $O/clips/heroSquare.mp4 26 "${sq[@]}"
cut $O/clips/heroPortrait.mp4 25 "${pt[@]}"
webp $O/clips/heroSquare.mp4 null $O/p/heroSquare.webp 80
webp $O/clips/heroPortrait.mp4 null $O/p/heroPortrait.webp 80

# --- Overheard: the guest's own words keep their burned caption (the scene covers the band).
cut $O/clips/ohAwesome.mp4 27 "$DTWR" 0 56 "crop=540:960:103:80"
cut $O/clips/ohBetter.mp4 27 "$M" 288 342 "crop=810:810:0:68,$P"
# Her stunned take is only 1.1 s: slow the two still poses 5x, keep the fast arm move real time.
cut $O/clips/ohSpeechless.mp4 27 \
  "$DTWR" 101 108 "crop=540:960:0:60,setpts=5*PTS,$MI" \
  "$DTWR" 108 112 "crop=540:960:0:60" \
  "$DTWR" 112 118 "crop=540:960:0:60,setpts=5*PTS,$MI"

# --- Montage moments (2.5–4 s, clean).
cut $O/clips/mWelcomeNames.mp4 27 "$M" 1563 1589 "$P,setpts=2.6*PTS,$MI"
# Crop stops just above the reel's caption, which starts at row ~1067 (it overlaps the bottom of the button).
cut $O/clips/mTouchStart.mp4 27 $S/v/DaEjstaIEmd.mp4 0 45 "crop=598:1062:20:0,$P,setpts=1.4*PTS,$MI"
cut $O/clips/mPrintInHand.mp4 27 "$M" 403 433 "$P" "$M" 1124 1170 "$P"
cut $O/clips/mPrintsPile.mp4 27 $S/v/DYymkzxIMfi.mp4 132 210 "$P"
cut $O/clips/mBrideGroom.mp4 27 \
  $S/v/DXgmysiiEqW.mp4 80 99 "crop=495:880:150:0,$P" \
  "$M" 1732 1770 "$P" \
  $S/v/DXgmysiiEqW.mp4 135 150 "crop=495:880:150:0,$P"
cut $O/clips/mDancers.mp4 27 "$M" 28 53 "$P" "$M" 95 116 "$P" "$M" 240 254 "$P"
cut $O/clips/mScreenSelfie.mp4 27 "$M" 118 140 "$P" "$M" 154 168 "$P" "$M" 196 225 "$P"
cut $O/clips/mFamily.mp4 27 "$M" 2562 2588 "$P" "$M" 1335 1353 "$P" "$M" 3155 3184 "$P"
cut $O/clips/mLaughing.mp4 27 "$M" 1863 1899 "$P" "$M" 2844 2887 "$P"
cut $O/clips/mPartyNeon.mp4 27 "$M" 492 555 "$P"

# --- Their occasion edits, whole and muted.
for pair in corpScanpan:corporate-scanpan70 galaExpo:gala-bridal-expo; do
  ff -i "$S/occ/${pair#*:}.mp4" -vf "$P" -an "${X264[@]}" -crf 27 "$O/clips/${pair%%:*}.mp4"
done
# wedSam2 is rotated to open on Astro's welcome screen with the couple's names (the shot at 5.367 s), so its
# poster (= first frame) is that screen; the loop still plays every shot once.
ff -i "$S/occ/wedding-sam2.mp4" -filter_complex \
  "[0:v]split[s1][s2];[s1]trim=start=5.366667,setpts=PTS-STARTPTS,$P[a];[s2]trim=end=5.366667,setpts=PTS-STARTPTS,$P[b];[a][b]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -an "${X264[@]}" -crf 27 "$O/clips/wedSam2.mp4"

for c in ohAwesome ohBetter ohSpeechless wedSam2 corpScanpan galaExpo mWelcomeNames mTouchStart mPrintInHand \
  mPrintsPile mBrideGroom mDancers mScreenSelfie mFamily mLaughing mPartyNeon; do poster $c; done

# --- Reels as posted, sound kept for the lightbox; poster is their own Instagram cover.
for id in DXgmysiiEqW DT-k6HJk4fd DVc9cujgE-t DURtEG_k_k- DVCokIBk5tB DaZMskIoeP6 DYymkzxIMfi DT4kEYkAM4r DaEjstaIEmd DTWrMlnkzii; do
  ff -i "$S/v/$id.mp4" -vf "$P" "${X264[@]}" -crf 27 -c:a aac -b:a 96k "$O/v/$id.mp4"
  webp "$S/img/$id.jpg" "$P" "$O/p/$id.webp" 78
done

# --- Scanpan 70th photos at two widths.
for n in 1 2 3 4 5 6 7 8 9 10 11; do
  for w in 1600 800; do webp "$S/scanpan/$n.jpg" "scale=$w:-1:flags=lanczos" "$O/img/scanpan$n-$w.webp" 78; done
done

# --- Print cells (4:5, one group in four poses). <src> <frame select> <crop>
cell() { webp "$1" "select=eq(n\,$2),crop=$3,scale=480:600:flags=lanczos" "$O/img/print-$4.webp" 82; }
i=1; for c in 500:625:684:1080 500:625:1228:1080 500:625:684:1836 500:625:1222:1838; do # the real SCANPAN 70 print
  cell $S/scanpan/10.jpg 0 $c corporate-$i; i=$((i + 1)); done
i=1; for c in 336:420:8:135 336:420:372:135 336:420:8:645 336:420:372:645; do # their 18th birthday print
  cell $S/v/DYymkzxIMfi.mp4 137 $c birthday-$i; i=$((i + 1)); done
i=1; for f in 428 441 454 467; do cell $S/v/DaZMskIoeP6.mp4 $f 720:900:0:330 gala-$i; i=$((i + 1)); done
i=1; for f in 1686 1692 1698 1704; do cell "$M" $f 1080:760:0:200 wedding-$i; i=$((i + 1)); done

# --- Review prints (4:5), in review order: Themiya, Effie, Shankar, Shelly Kar, Tanila, harrish.
R="scale=640:800:flags=lanczos"
webp $S/v/DaZMskIoeP6.mp4 "select=eq(n\,150),crop=720:900:0:340,$R" $O/img/review-1.webp 82 # below the reel's caption
webp $S/img/DVxMsqViN5y.jpg "crop=640:800:0:150" $O/img/review-2.webp 82
webp $S/scanpan/7.jpg "crop=1920:2400:900:0,$R" $O/img/review-3.webp 82
webp $S/v/DXgmysiiEqW.mp4 "select=eq(n\,15),crop=704:880:8:0,$R" $O/img/review-4.webp 82
webp $S/occ/wedding-pic.jpg "crop=1320:1650:0:250,$R" $O/img/review-5.webp 82
webp $S/img/DTWrMlnkzii.jpg "crop=640:800:0:200" $O/img/review-6.webp 82

du -sh $O
