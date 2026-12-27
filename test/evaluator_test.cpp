#include <iostream>

#include "../header/lexer.hpp"
#include "../header/parser.hpp"
#include "../header/evaluator.hpp"
#include "../header/environment.hpp"

void TestEvalIntegerExpression();
void TestEvalPrograms();
Object *testEval(std::string input);
void testIntegerObject(Object *obj, int expected);

int failures = 0;

int main()
{
	TestEvalIntegerExpression();
	TestEvalPrograms();

	return failures == 0 ? 0 : 1;
}

void TestEvalIntegerExpression()
{
	std::vector<std::pair<std::string, int>> tests = {
		{"5", 5},
		{"10", 10},
	};

	for (auto test : tests)
	{
		Object *obj = testEval(test.first);
		testIntegerObject(obj, test.second);
	}
}

void TestEvalPrograms()
{
	// program, and what its result should look like when inspected
	std::vector<std::pair<std::string, std::string>> tests = {
		// pop
		{"let a = [1, 2]; pop(a); a;", "[1]"},
		{"let s = stack<> {1, 2}; pop(s); s;", "stack<> {top: 1}"},
		{"let d = deque<> {1, 2, 3}; pop_front(d); pop_back(d); d;", "deque<> {front: 2, back: 2}"},
		{"pop([]);", "error: cannot pop from empty array"},

		// builtins called without arguments
		{"pop();", "error: argument length (0) not equal to parameter length (1)"},
		{"pop_front();", "error: argument length (0) not equal to parameter length (1)"},
		{"pop_back();", "error: argument length (0) not equal to parameter length (1)"},
		{"insert();", "error: argument length (0) not equal to parameter length (2 for hashset, 3 for hashmap)"},

		// empty programs and blocks
		{"", "NULL"},
		{"let f = def() {}; f();", "NULL"},
		{"if (true) {}", "NULL"},
		{"let i = 0; while (i < 0) {} i;", "0"},

		// an error stops the program, wherever it happens
		{"foo; 5;", "error : identifier not found -> foo"},
		{"let x = foo; 5;", "error : identifier not found -> foo"},
		{"len(foo); 5;", "error : identifier not found -> foo"},
		{"[1, foo]; 5;", "error : identifier not found -> foo"},
		{"if (foo) { 1; } else { 2; }", "error : identifier not found -> foo"},
		{"while (true) { foo; }", "error : identifier not found -> foo"},
		{"let f = def() { foo; return 1; }; f(); 5;", "error : identifier not found -> foo"},
		{"1 + (2 + \"a\");", "error: type mismatch -> INTEGER + STRING"},

		// find on hashmaps and hashsets gives a usable boolean
		{"if (find(hashset<> {1}, 2)) { \"yes\"; } else { \"no\"; }", "no"},
		{"if (find({1: 2}, 1)) { \"yes\"; } else { \"no\"; }", "yes"},
		{"!find({1: 2}, 5);", "true"},

		// builtins, variables and early return still work
		{"len(\"abc\");", "3"},
		{"let len = 5; len;", "5"},
		{"return 7; 8;", "7"},
		{"let f = def(n) { if (n == 0) { return 1; } return n * f(n - 1); }; f(5);", "120"},
	};

	for (auto test : tests)
	{
		std::string got = testEval(test.first)->inspect();

		if (got != test.second)
		{
			failures++;
			std::cout << "wrong result for: " << test.first << "\n  got=" << got << "\n  want=" << test.second << std::endl;
		}
	}
}

Object *testEval(std::string input)
{
	Lexer lexer;
	lexer.New(input);

	Parser parser;
	parser.New(lexer);

	Program *program = parser.ParseProgram();

	Evaluator evaluator;
	Environment *env = new Environment();

	Object *obj = evaluator.Eval(program, env);
	return obj;
}

void testIntegerObject(Object *obj, int expected)
{
	if (obj->type() != "INTEGER")
	{
		failures++;
		std::cout << "object is not Integer, got=" << obj->type() << std::endl;
		return;
	}

	Integer *intObj = (Integer *)obj;

	std::cout << intObj->value << std::endl;

	if (intObj->value != expected)
	{
		failures++;
		std::cout << "object has wrong value, got=" << intObj->value << " want=" << expected << std::endl;
	}
}