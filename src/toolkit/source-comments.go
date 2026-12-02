package main

import (
	"encoding/json"
	"fmt"
	"go/scanner"
	"go/token"
	"os"
	"path/filepath"
)

type entry struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Column  int    `json:"column"`
	Text    string `json:"text,omitempty"`
	Message string `json:"message,omitempty"`
}

func main() {
	if err := scan(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func scan() error {
	var names []string
	if err := json.NewDecoder(os.Stdin).Decode(&names); err != nil {
		return err
	}
	output := json.NewEncoder(os.Stdout)
	for _, name := range names {
		source, err := os.ReadFile(filepath.FromSlash(name))
		if err != nil {
			return err
		}
		file := token.NewFileSet().AddFile(name, -1, len(source))
		var lexer scanner.Scanner
		lexer.Init(file, source, func(pos token.Position, message string) {
			if err == nil {
				location := file.PositionFor(file.Pos(pos.Offset), false)
				err = output.Encode(entry{File: name, Line: location.Line, Column: location.Column, Message: message})
			}
		}, scanner.ScanComments)
		for err == nil {
			pos, kind, text := lexer.Scan()
			if err != nil || kind == token.EOF {
				break
			}
			if kind == token.COMMENT {
				location := file.PositionFor(pos, false)
				err = output.Encode(entry{File: name, Line: location.Line, Column: location.Column, Text: text})
			}
		}
		if err != nil {
			return err
		}
	}
	return nil
}
