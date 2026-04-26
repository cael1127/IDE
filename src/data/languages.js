export const LANGUAGES = [
  {
    id: 'python',
    name: 'Python',
    highlight: 'python',
    starter: `def fibonacci(n):
  seq = [0, 1]
  while len(seq) < n:
    seq.append(seq[-1] + seq[-2])
  return seq

values = fibonacci(7)
print(values)`,
    result: {
      output: '[0, 1, 1, 2, 3, 5, 8]',
      variables: [
        { name: 'n', type: 'number', value: 7 },
        { name: 'seq', type: 'array', value: '[0,1,1,2,3,5,8]' },
        { name: 'values', type: 'array', value: '[0,1,1,2,3,5,8]' },
      ],
      trace: [
        { step: 1, line: 1, description: 'Initialize fibonacci function', vars_changed: ['n'] },
        { step: 2, line: 2, description: 'Seed sequence array', vars_changed: ['seq'] },
        { step: 3, line: 4, description: 'Append next fibonacci values', vars_changed: ['seq'] },
        { step: 4, line: 8, description: 'Print generated values', vars_changed: ['values'] },
      ],
      structures: [
        { type: 'array', name: 'seq', data: [0, 1, 1, 2, 3, 5, 8] },
        {
          type: 'tree',
          name: 'fib_tree',
          data: {
            nodes: [
              { id: 1, value: 5, x: 160, y: 36 },
              { id: 2, value: 3, x: 100, y: 94 },
              { id: 3, value: 2, x: 220, y: 94 },
              { id: 4, value: 2, x: 72, y: 150 },
              { id: 5, value: 1, x: 128, y: 150 },
            ],
            edges: [
              [1, 2],
              [1, 3],
              [2, 4],
              [2, 5],
            ],
          },
        },
      ],
      chart_data: { labels: ['0', '1', '2', '3', '4', '5', '6'], values: [0, 1, 1, 2, 3, 5, 8], chart_type: 'line' },
      error: null,
    },
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    highlight: 'javascript',
    starter: `const arr = [3, 7, 10, 14, 19, 23];
let left = 0, right = arr.length - 1;
const target = 14;
while (left <= right) {
  const mid = Math.floor((left + right) / 2);
  if (arr[mid] === target) {
    console.log('Found at', mid);
    break;
  }
  if (arr[mid] < target) left = mid + 1;
  else right = mid - 1;
}`,
    result: {
      output: 'Found at 3',
      variables: [
        { name: 'target', type: 'number', value: 14 },
        { name: 'mid', type: 'number', value: 3 },
        { name: 'left', type: 'number', value: 3 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Prepare sorted array', vars_changed: ['arr'] },
        { step: 2, line: 4, description: 'Compute middle index', vars_changed: ['mid'] },
        { step: 3, line: 6, description: 'Target matched at index 3', vars_changed: ['left'] },
      ],
      structures: [{ type: 'array', name: 'arr', data: [3, 7, 10, 14, 19, 23] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    highlight: 'typescript',
    starter: `type User = {
  name: string;
  score: number;
  active: boolean;
};

const user: User = { name: 'Mina', score: 88, active: true };
console.log(user.name, user.score);`,
    result: {
      output: 'Mina 88',
      variables: [
        { name: 'user.name', type: 'string', value: 'Mina' },
        { name: 'user.score', type: 'number', value: 88 },
        { name: 'user.active', type: 'boolean', value: true },
      ],
      trace: [
        { step: 1, line: 1, description: 'Declare typed User shape', vars_changed: ['User'] },
        { step: 2, line: 7, description: 'Create typed user object', vars_changed: ['user'] },
        { step: 3, line: 8, description: 'Output selected fields', vars_changed: [] },
      ],
      structures: [{ type: 'dict', name: 'user', data: { name: 'Mina', score: 88, active: true } }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'java',
    name: 'Java',
    highlight: 'java',
    starter: `int[] nums = {7, 2, 9, 1, 5};
for (int i = 0; i < nums.length; i++) {
  for (int j = 0; j < nums.length - i - 1; j++) {
    if (nums[j] > nums[j + 1]) {
      int tmp = nums[j];
      nums[j] = nums[j + 1];
      nums[j + 1] = tmp;
    }
  }
}
System.out.println(Arrays.toString(nums));`,
    result: {
      output: '[1, 2, 5, 7, 9]',
      variables: [
        { name: 'tmp', type: 'number', value: 7 },
        { name: 'i', type: 'number', value: 4 },
        { name: 'j', type: 'number', value: 0 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create unsorted array', vars_changed: ['nums'] },
        { step: 2, line: 4, description: 'Swap larger values forward', vars_changed: ['tmp', 'nums'] },
        { step: 3, line: 11, description: 'Array sorted and printed', vars_changed: ['nums'] },
      ],
      structures: [{ type: 'array', name: 'nums', data: [1, 2, 5, 7, 9] }],
      chart_data: { labels: ['1', '2', '3', '4', '5'], values: [1, 2, 5, 7, 9], chart_type: 'bar' },
      error: null,
    },
  },
  {
    id: 'c',
    name: 'C',
    highlight: 'c',
    starter: `int nums[] = {4, 8, 12, 16};
int *ptr = nums;
printf("%d\\n", *(ptr + 2));`,
    result: {
      output: '12',
      variables: [
        { name: 'ptr', type: 'object', value: '&nums[0]' },
        { name: 'offset', type: 'number', value: 2 },
        { name: 'value', type: 'number', value: 12 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Allocate integer array', vars_changed: ['nums'] },
        { step: 2, line: 2, description: 'Point ptr to array base', vars_changed: ['ptr'] },
        { step: 3, line: 3, description: 'Read value at pointer offset', vars_changed: ['value'] },
      ],
      structures: [{ type: 'array', name: 'nums', data: [4, 8, 12, 16] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'cpp',
    name: 'C++',
    highlight: 'cpp',
    starter: `std::vector<int> stack;
stack.push_back(3);
stack.push_back(6);
stack.push_back(9);
stack.pop_back();
std::cout << stack.back();`,
    result: {
      output: '6',
      variables: [
        { name: 'top', type: 'number', value: 6 },
        { name: 'size', type: 'number', value: 2 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Initialize stack vector', vars_changed: ['stack'] },
        { step: 2, line: 4, description: 'Push values onto stack', vars_changed: ['stack'] },
        { step: 3, line: 5, description: 'Pop and read stack top', vars_changed: ['stack', 'top'] },
      ],
      structures: [{ type: 'array', name: 'stack', data: [3, 6] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'csharp',
    name: 'C#',
    highlight: 'csharp',
    starter: `var words = new[] {"cat", "dog", "cat", "bird"};
var counts = new Dictionary<string, int>();
foreach (var w in words) {
  counts[w] = counts.ContainsKey(w) ? counts[w] + 1 : 1;
}
Console.WriteLine(counts["cat"]);`,
    result: {
      output: '2',
      variables: [
        { name: 'counts.cat', type: 'number', value: 2 },
        { name: 'counts.dog', type: 'number', value: 1 },
        { name: 'counts.bird', type: 'number', value: 1 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Load input words', vars_changed: ['words'] },
        { step: 2, line: 4, description: 'Update dictionary frequencies', vars_changed: ['counts'] },
        { step: 3, line: 6, description: 'Print cat frequency', vars_changed: [] },
      ],
      structures: [{ type: 'dict', name: 'counts', data: { cat: 2, dog: 1, bird: 1 } }],
      chart_data: { labels: ['cat', 'dog', 'bird'], values: [2, 1, 1], chart_type: 'bar' },
      error: null,
    },
  },
  {
    id: 'go',
    name: 'Go',
    highlight: 'go',
    starter: `scores := map[string]int{"api": 90, "ui": 84}
go func() {
  scores["worker"] = 76
}()
fmt.Println(scores["api"])`,
    result: {
      output: '90',
      variables: [
        { name: 'scores.api', type: 'number', value: 90 },
        { name: 'scores.ui', type: 'number', value: 84 },
        { name: 'scores.worker', type: 'number', value: 76 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create score map', vars_changed: ['scores'] },
        { step: 2, line: 2, description: 'Spawn goroutine updating worker score', vars_changed: ['scores.worker'] },
        { step: 3, line: 5, description: 'Read api score', vars_changed: [] },
      ],
      structures: [
        { type: 'dict', name: 'scores', data: { api: 90, ui: 84, worker: 76 } },
        {
          type: 'graph',
          name: 'service_links',
          data: {
            nodes: [
              { id: 'A', label: 'api', x: 90, y: 90 },
              { id: 'B', label: 'ui', x: 190, y: 44 },
              { id: 'C', label: 'job', x: 240, y: 134 },
            ],
            edges: [
              { from: 'A', to: 'B', weight: 4 },
              { from: 'A', to: 'C', weight: 2 },
              { from: 'B', to: 'C', weight: 1 },
            ],
          },
        },
      ],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'rust',
    name: 'Rust',
    highlight: 'rust',
    starter: `let mut values = vec![2, 4, 6];
values.push(8);
let sum: i32 = values.iter().sum();
println!("{}", sum);`,
    result: {
      output: '20',
      variables: [
        { name: 'values', type: 'array', value: '[2,4,6,8]' },
        { name: 'sum', type: 'number', value: 20 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create mutable vector', vars_changed: ['values'] },
        { step: 2, line: 2, description: 'Push extra value', vars_changed: ['values'] },
        { step: 3, line: 3, description: 'Compute vector sum', vars_changed: ['sum'] },
      ],
      structures: [{ type: 'array', name: 'values', data: [2, 4, 6, 8] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'ruby',
    name: 'Ruby',
    highlight: 'ruby',
    starter: `stats = { apples: 3, oranges: 5 }
stats.each do |k, v|
  puts "#{k}=#{v}"
end`,
    result: {
      output: 'apples=3\noranges=5',
      variables: [
        { name: 'stats.apples', type: 'number', value: 3 },
        { name: 'stats.oranges', type: 'number', value: 5 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create hash map', vars_changed: ['stats'] },
        { step: 2, line: 2, description: 'Iterate key value pairs', vars_changed: ['k', 'v'] },
        { step: 3, line: 3, description: 'Print each entry', vars_changed: [] },
      ],
      structures: [{ type: 'dict', name: 'stats', data: { apples: 3, oranges: 5 } }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'php',
    name: 'PHP',
    highlight: 'php',
    starter: `$values = [2, 4, 6, 8];
$doubled = array_map(fn($v) => $v * 2, $values);
echo implode(',', $doubled);`,
    result: {
      output: '4,8,12,16',
      variables: [
        { name: 'values', type: 'array', value: '[2,4,6,8]' },
        { name: 'doubled', type: 'array', value: '[4,8,12,16]' },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create input array', vars_changed: ['values'] },
        { step: 2, line: 2, description: 'Map values to doubled array', vars_changed: ['doubled'] },
        { step: 3, line: 3, description: 'Print mapped values', vars_changed: [] },
      ],
      structures: [{ type: 'array', name: 'doubled', data: [4, 8, 12, 16] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'swift',
    name: 'Swift',
    highlight: 'swift',
    starter: `struct Book {
  let title: String
  let pages: Int
}
let books = [Book(title: "A", pages: 120), Book(title: "B", pages: 220)]
print(books[1].pages)`,
    result: {
      output: '220',
      variables: [
        { name: 'books.count', type: 'number', value: 2 },
        { name: 'books[1].pages', type: 'number', value: 220 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Define struct type Book', vars_changed: ['Book'] },
        { step: 2, line: 5, description: 'Create array of books', vars_changed: ['books'] },
        { step: 3, line: 6, description: 'Print selected page count', vars_changed: [] },
      ],
      structures: [{ type: 'array', name: 'books.pages', data: [120, 220] }],
      chart_data: null,
      error: null,
    },
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    highlight: 'kotlin',
    starter: `val nums = listOf(1, 2, 3, 4, 5)
val transformed = nums.filter { it % 2 == 1 }.map { it * 3 }
println(transformed)`,
    result: {
      output: '[3, 9, 15]',
      variables: [
        { name: 'nums', type: 'array', value: '[1,2,3,4,5]' },
        { name: 'transformed', type: 'array', value: '[3,9,15]' },
      ],
      trace: [
        { step: 1, line: 1, description: 'Create source list', vars_changed: ['nums'] },
        { step: 2, line: 2, description: 'Filter odd values and map x3', vars_changed: ['transformed'] },
        { step: 3, line: 3, description: 'Output transformed list', vars_changed: [] },
      ],
      structures: [{ type: 'array', name: 'transformed', data: [3, 9, 15] }],
      chart_data: { labels: ['0', '1', '2'], values: [3, 9, 15], chart_type: 'bar' },
      error: null,
    },
  },
  {
    id: 'r',
    name: 'R',
    highlight: 'r',
    starter: `vals <- c(2, 4, 6, 8, 10)
mean_val <- mean(vals)
sd_val <- sd(vals)
print(mean_val)`,
    result: {
      output: '6',
      variables: [
        { name: 'vals', type: 'array', value: '[2,4,6,8,10]' },
        { name: 'mean_val', type: 'number', value: 6 },
        { name: 'sd_val', type: 'number', value: 3.16 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Build numeric vector', vars_changed: ['vals'] },
        { step: 2, line: 2, description: 'Compute mean', vars_changed: ['mean_val'] },
        { step: 3, line: 3, description: 'Compute standard deviation', vars_changed: ['sd_val'] },
      ],
      structures: [{ type: 'array', name: 'vals', data: [2, 4, 6, 8, 10] }],
      chart_data: { labels: ['1', '2', '3', '4', '5'], values: [2, 4, 6, 8, 10], chart_type: 'line' },
      error: null,
    },
  },
  {
    id: 'sql',
    name: 'SQL',
    highlight: 'sql',
    starter: `SELECT department, COUNT(*) AS total
FROM employees
GROUP BY department
ORDER BY total DESC;`,
    result: {
      output: 'Engineering 5\nDesign 3\nSales 2',
      variables: [
        { name: 'rows', type: 'number', value: 3 },
        { name: 'max_total', type: 'number', value: 5 },
      ],
      trace: [
        { step: 1, line: 1, description: 'Scan employee rows', vars_changed: ['rows'] },
        { step: 2, line: 3, description: 'Group by department and count', vars_changed: ['department_totals'] },
        { step: 3, line: 4, description: 'Sort groups by total descending', vars_changed: [] },
      ],
      structures: [{ type: 'dict', name: 'department_totals', data: { Engineering: 5, Design: 3, Sales: 2 } }],
      chart_data: { labels: ['Engineering', 'Design', 'Sales'], values: [5, 3, 2], chart_type: 'bar' },
      error: null,
    },
  },
]

export const DEFAULT_LANGUAGE_ID = 'python'
