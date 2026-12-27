// Mod has no comment syntax yet, so the programs explain themselves with print().
const EXAMPLES = {
	"Hello world": `print("Hello World");
`,

	"Functions and closures": `let square = def(x) { x * x };
print("square:", square(5));

let tripleCall = def(x, func) {
	func(func(func(x)));
};
print("square, three times:", tripleCall(2, square));

let adder = def(x) {
	return def(y) { x + y };
};
let addTen = adder(10);
print("closure:", addTen(32));
`,

	"Recursion": `let factorial = def(n) {
	if (n == 0) {
		return 1;
	}
	return n * factorial(n - 1);
};

let gcd = def(x, y) {
	if (y == 0) {
		return x;
	}
	return gcd(y, x % y);
};

print("factorial(10):", factorial(10));
print("gcd(48, 36):", gcd(48, 36));
`,

	"FizzBuzz": `let i = 1;

while (i <= 20) {
	if (i % 15 == 0) {
		print("FizzBuzz");
	}
	else {
		if (i % 3 == 0) {
			print("Fizz");
		}
		else {
			if (i % 5 == 0) {
				print("Buzz");
			}
			else {
				print(i);
			}
		}
	}
	i = i + 1;
}
`,

	"Higher-order functions": `let map = def(items, func) {
	let result = [];
	let i = 0;
	while (i < len(items)) {
		push(result, func(items[i]));
		i = i + 1;
	}
	return result;
};

let filter = def(items, keep) {
	let result = [];
	let i = 0;
	while (i < len(items)) {
		if (keep(items[i])) {
			push(result, items[i]);
		}
		i = i + 1;
	}
	return result;
};

let nums = [1, 2, 3, 4, 5, 6];
print("squares:", map(nums, def(n) { n * n }));
print("evens:", filter(nums, def(n) { n % 2 == 0 }));
`,

	"Data structures": `let langs = {"mod": 2021, "python": 1991};
insert(langs, "lua", 1993);
print("hashmap:", langs["lua"], "entries:", len(langs));

let seen = hashset<> {9, "bar", false};
print("hashset has 9:", find(seen, 9));

let plates = stack<> {1, 2};
push(plates, 3);
print(plates);

let line = queue<> {"first", "second"};
print(line);

let ends = deque<> {2, 3};
push_front(ends, 1);
push_back(ends, 4);
print(ends);

let biggest = max_heap<int> {4, 9, 5};
push(biggest, 20);
print(biggest);

let smallest = min_heap<str> {"p", "m", "x"};
print(smallest);
`,
};
