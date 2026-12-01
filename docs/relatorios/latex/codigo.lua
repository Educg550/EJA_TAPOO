-- Código em linha (\cod): imprime o texto literalmente e permite quebra de linha
-- depois de / . _ : , ( para que nomes longos não ultrapassem a margem.
local quebras = { ["/"] = true, ["."] = true, ["_"] = true, [":"] = true, [","] = true, ["("] = true }

function codigo(texto)
  texto = texto:gsub("##", "#")
  local posicao = 0
  local total = utf8.len(texto)
  for _, ponto in utf8.codes(texto) do
    local c = utf8.char(ponto)
    posicao = posicao + 1
    tex.sprint(-2, c)
    if quebras[c] and posicao > 1 and posicao < total then
      tex.sprint("\\allowbreak{}")
    end
  end
end
