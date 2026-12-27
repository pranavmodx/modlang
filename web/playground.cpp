// WebAssembly entry point for the browser playground (see `make playground`).
// It uses the interpreter as is; only the reporting around it differs from main.cpp.

#include <iostream>
#include <string>

#include <emscripten/emscripten.h>

#include "../header/lexer.hpp"
#include "../header/parser.hpp"
#include "../header/evaluator.hpp"

// Results and errors go to web/worker.js separately from print() output,
// so the page can style them differently.
EM_JS(void, report, (const char *kind, const char *text), {
	Module.report(UTF8ToString(kind), UTF8ToString(text));
});

extern "C" EMSCRIPTEN_KEEPALIVE void run_source(const char *source)
{
	std::string input(source);

	Lexer lexer;
	Parser parser;
	Evaluator evaluator;
	Environment *env = new Environment();

	lexer.New(input);
	parser.New(lexer);

	Program *program = parser.ParseProgram();

	if (!parser.Errors().empty())
	{
		for (auto error : parser.Errors())
			report("error", error.c_str());
		return;
	}

	// Evaluated one statement at a time, so that the first error stops the
	// program and is reported as an error rather than as its result.
	Object *result = nullptr;

	for (Statement *stmt : program->statements)
	{
		result = evaluator.Eval(stmt, env);

		if (Error *error = dynamic_cast<Error *>(result))
		{
			std::cout << std::flush;
			report("error", error->value.c_str());
			return;
		}

		if (ReturnValue *returned = dynamic_cast<ReturnValue *>(result))
		{
			result = returned->value;
			break;
		}
	}

	std::cout << std::flush;

	if (result != nullptr && result->type() != NULL_OBJ)
		report("result", result->inspect().c_str());
}
