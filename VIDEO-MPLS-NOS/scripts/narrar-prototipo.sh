#!/bin/zsh
# Regenera la locución del prototipo con la voz Paulina de macOS.
# No llama a ningún servicio de pago. Requiere say, afconvert y ffmpeg.
set -euo pipefail
cd "$(dirname "$0")/.."

VOICE="Paulina"
RATE=158
mkdir -p tmp/voz public/narracion/prototipo public/subtitulos

ffmpeg -y -f lavfi -i anullsrc=channel_layout=mono:sample_rate=48000 -t 0.12 tmp/voz/gap.wav -hide_banner -loglevel error
ffmpeg -y -f lavfi -i anullsrc=channel_layout=mono:sample_rate=48000 -t 0.28 tmp/voz/head.wav -hide_banner -loglevel error
ffmpeg -y -f lavfi -i anullsrc=channel_layout=mono:sample_rate=48000 -t 0.46 tmp/voz/tail.wav -hide_banner -loglevel error

synth() {
  local id="$1"
  local text="$2"
  say -v "$VOICE" -r "$RATE" -o "tmp/voz/${id}.aiff" "$text"
  afconvert -f WAVE -d LEI16@48000 -c 1 "tmp/voz/${id}.aiff" "tmp/voz/${id}.wav"
}

synth i1 "Eme pe ele ese conmuta por etiquetas."
synth i2 "El tránsito sigue una etiqueta corta y no consulta la red del cliente."
synth i3 "Esta secuencia usa la red real del laboratorio, con MikroTik ce hache erre."
synth t1 "El pedido de la empresa A va de diez punto diez punto diez punto diez al servidor diez punto veinte punto veinte punto diez."
synth t2 "Con métrica treinta y uno, el camino pasa por pe e uno, pe uno, pe dos y pe e dos."
synth t3 "La empresa B repite esas direcciones en otra tabla."
synth o1 "El tres de diciembre de dos mil veintiséis, pe e uno impuso dos etiquetas."
synth o2 "Transporte diecinueve y, debajo, la dieciséis. Eso es un push."
synth o3 "Pe uno cambia solo la externa, de diecinueve a veinte. Eso es un swap."
synth o4 "Pe dos retira el transporte porque pe e dos anunció la etiqueta tres. Es pe hache pe."
synth o5 "A pe e dos llega únicamente la dieciséis."

echo "Frases listas en tmp/voz. Vuelve a armar los WAV de escena si cambian las duraciones:"
echo "  public/narracion/prototipo/01-intro.wav"
echo "  public/narracion/prototipo/02-topologia.wav"
echo "  public/narracion/prototipo/03-operaciones.wav"
echo "Si la duración cambia, hay que actualizar los cuadros de src/MplsNos.tsx, src/Root.tsx y los startMs de los subtítulos."
