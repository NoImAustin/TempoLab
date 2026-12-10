$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
cd D:\TempoLab
node node_modules/.bin/tsc.cmd --noEmit -p tsconfig.json
