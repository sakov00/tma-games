param([string]$InputDirectory='.local-tools')
$ErrorActionPreference='Stop'
$root=(Resolve-Path $InputDirectory).Path
$covers=(Resolve-Path 'public/game-assets/covers').Path
$art=(Resolve-Path 'public/game-assets/art').Path
function Decode($name){
 $png=Join-Path $root "$name.png"
 [IO.File]::WriteAllBytes($png,[Convert]::FromBase64String([IO.File]::ReadAllText((Join-Path $root "$name.b64"))))
 return $png
}
function Slice($name,$columns,$rows,$names,$dest,$width,$height,$quality){
 $png=Decode $name
 $dim=(& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x $png).Split('x');$iw=[int]$dim[0];$ih=[int]$dim[1]
 for($i=0;$i -lt $names.Count;$i++){
  if(!$names[$i]){continue};$col=$i%$columns;$row=[int][Math]::Floor($i/$columns)
  $x=[int][Math]::Round($col*$iw/$columns)+2;$y=[int][Math]::Round($row*$ih/$rows)+2
  $w=[int][Math]::Round(($col+1)*$iw/$columns)-2-$x;$h=[int][Math]::Round(($row+1)*$ih/$rows)-2-$y
  $filter="crop=${w}:${h}:${x}:${y}:exact=1,scale=${width}:${height}:flags=lanczos,setsar=1"
  & ffmpeg -hide_banner -loglevel error -y -i $png -vf $filter -frames:v 1 -q:v $quality (Join-Path $dest ($names[$i]+'.jpg'))
  if($LASTEXITCODE -ne 0){throw "Crop failed for $($names[$i])"}
 }
}
Slice 'newCover0' 2 6 ('harvest fishing bridge story-doctor treasure sound-delivery sound-lab sound-balloons syllable-castle word-market preposition-room opposite-gates'.Split(' ')) $covers 624 208 4
Slice 'newCover1' 2 3 ('sound-ladder sentence-garden story-path letter-workshop memory-island logic-quest'.Split(' ')) $covers 624 208 4
$letter=Decode 'letterWorkshopCover'; & ffmpeg -hide_banner -loglevel error -y -i $letter -vf 'scale=624:208:flags=lanczos,setsar=1' -frames:v 1 -q:v 4 (Join-Path $covers 'letter-workshop.jpg')
Slice 'newObject0' 6 6 (1..36 | ForEach-Object {'c'+$_.ToString('00')}) $art 224 224 6
Slice 'newObject1' 6 6 (1..36 | ForEach-Object {'d'+$_.ToString('00')}) $art 224 224 6
