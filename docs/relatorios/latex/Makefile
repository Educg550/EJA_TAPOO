# Gera os PDFs dos relatórios em docs/relatorios/ com LuaLaTeX.
# Uso: make (todos), make padroes (um só), make clean.
RELATORIOS = boas-praticas padroes testes conceitos-poo
LATEXMK = latexmk -lualatex -interaction=nonstopmode -halt-on-error -outdir=build

.PHONY: all clean $(RELATORIOS)

all: $(RELATORIOS)

$(RELATORIOS): %: ../%.pdf

../%.pdf: %.tex preambulo.tex
	$(LATEXMK) $<
	cp build/$*.pdf $@

clean:
	rm -rf build
