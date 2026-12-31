// Made by tools/bring-720.mjs. Do not edit here.
const COURSE720={
 "weeks": [
  {
   "week": 1,
   "texts": [
    [
     "Sets & relations",
     "How do we say which things belong together? A set is a collection, such as every legal input to a program. We compare and combine sets using subsets, power sets and set operations. A Cartesian product contains every possible pair, and a relation picks out the pairs that go together."
    ],
    [
     "Functions & mappings",
     "What makes something a function? Each input in its domain gets exactly one output in its codomain. The range is the set of outputs it actually reaches. A one-to-one function never gives two inputs the same output, and an onto function reaches the whole codomain."
    ],
    [
     "Logic & quantifiers",
     "“Every lock has some key that opens it” is different from “some key opens every lock.” The order of “every” and “some” changes the meaning. We also use “not,” “if…then” and “if and only if” to build precise claims."
    ],
    [
     "Graphs & languages",
     "How do we describe connections and text precisely? A graph is a set of points, called vertices, joined by edges. A string is a finite sequence of symbols from an alphabet, and a language is a set of strings."
    ],
    [
     "Translate specifications",
     "Can you state the same claim in English, symbols, a diagram and code? Translating it exposes anything vague. We start with four questions. Can these constraints be satisfied? Will this program halt? Are these two things equivalent? Can we get from here to there?"
    ]
   ]
  },
  {
   "week": 2,
   "texts": [
    [
     "Problem specifications",
     "How do we know what counts as a solution? A specification identifies legal inputs and acceptable outputs. A correctness condition states how the two must relate."
    ],
    [
     "Problem types",
     "The same constraints can lead to five different problems. Does a solution exist? Can we find one? How many are there? Can we list them all? Which one is best? In order, these are decision, search, counting, enumeration and optimization."
    ],
    [
     "Solver reductions",
     "Can a solver for one problem solve another? SAT asks whether some assignment makes a formula true. If we can count the solutions, we know whether one exists. If we can only get yes or no answers, we can still find a solution by fixing one variable at a time."
    ],
    [
     "Finding vs. checking",
     "Why might checking an answer take less work than finding it? Finding one can mean searching through many candidates. Checking means testing a single candidate against the specification. A candidate that passes is called a witness."
    ],
    [
     "Search & learning",
     "Which methods benefit most from more computing power? Rich Sutton argues that general methods, such as search and learning, win out over time as computing gets cheaper. We ask what that means for AI."
    ],
    [
     "Program contracts",
     "Can a program never give a wrong answer and still fail? Yes, if it never stops. On valid inputs, partial correctness means that any answer it returns is right. Total correctness means that it also always returns one."
    ]
   ]
  },
  {
   "week": 3,
   "texts": [
    [
     "Circuits & hardware",
     "How little hardware does computing need? NAND gates alone can build any true-or-false function with a fixed number of input bits. A general-purpose computer also needs control and, in theory, unlimited storage."
    ],
    [
     "Automata & stacks",
     "What can a machine recognize with a fixed amount of memory? A deterministic finite automaton (DFA) follows one path through its states. A nondeterministic one (NFA) can follow several paths at once. Both recognize the same languages, called the regular languages."
    ],
    [
     "Language descriptions",
     "Can two different descriptions mean the same thing? Algorithms can convert finite automata into regular expressions, and back, without changing the language. To show that two descriptions differ, find one string that only one of them accepts."
    ]
   ]
  },
  {
   "week": 4,
   "texts": [
    [
     "Automata & stacks",
     "What can a stack remember that a fixed number of states cannot? A nondeterministic pushdown automaton can store the first half of a palindrome, guess the midpoint and match the second half. A context-free grammar can generate the same palindromes."
    ],
    [
     "Language descriptions",
     "How do compilers describe nested code? They use grammars. The Chomsky hierarchy sorts languages by how much freedom their grammar rules allow. One step beyond context-free are the context-sensitive languages. They match linear bounded automata, which are nondeterministic machines limited to the space the input takes up."
    ],
    [
     "Recursive functions",
     "When can we be sure that a program will stop? Functions built by composition and primitive recursion always give an answer, like a loop with a fixed bound. An open-ended search, called unbounded minimization, may run forever. We use induction to prove that recursive addition is always correct."
    ],
    [
     "Language restrictions",
     "What do we gain by giving something up? Safe Rust restricts how programs are written, and the compiler can then guarantee memory safety. It can still compute anything unsafe Rust can. Primitive recursion gives up some computable functions, and every program is guaranteed to stop."
    ]
   ]
  },
  {
   "week": 5,
   "texts": [
    [
     "Universal computation",
     "Why can very different machines compute the same functions? A Turing machine is a finite automaton plus an unlimited tape it can read and write. It can simulate any ordinary program, and an ordinary program with unlimited memory can simulate it. Lambda calculus is another equivalent model. The Church–Turing thesis says that these models capture everything a step-by-step procedure can compute."
    ],
    [
     "AI tools & abstraction",
     "What does an AI agent gain from tools? Each layer of abstraction, from hardware to programming languages, hides the details below it. External memory and the ability to run code change what an agent can do in practice."
    ],
    [
     "Time, space & encoding",
     "How do we measure the cost of a computation? We compare time and memory with the length of the input. That length depends on how the input is written. In binary, sixteen is 10000. In unary, it takes sixteen marks."
    ],
    [
     "Decision classes",
     "Is finding a solution as easy as checking one? P is the set of yes/no problems we can solve in polynomial time. NP is the set whose yes answers have short proofs, called certificates, that we can check in polynomial time."
    ]
   ]
  },
  {
   "week": 6,
   "texts": [
    [
     "Program contracts",
     "What does a program promise? Preconditions say what must be true of the input. Postconditions say what must be true of the result. Total correctness also promises that the program stops."
    ],
    [
     "Invariants & termination",
     "How can we prove that a loop works for every valid input? An invariant is a fact that stays true each time around the loop. A whole number that keeps decreasing but can’t drop below zero shows that the loop must stop."
    ],
    [
     "Time, space & encoding",
     "Can two machines have equal power but different speed? We count tape movements as a one-tape machine and a two-tape machine check for palindromes. Growth rates describe how the cost rises as the input gets longer."
    ],
    [
     "Decision classes",
     "What does a fast checker tell us? A path shows that one point can reach another, and a satisfying assignment shows that a formula can be satisfied. Both are quick to check. Nobody knows whether every problem in NP is also in P. Graph isomorphism, which asks whether two graphs have the same structure, is in NP, but nobody knows whether it is in P."
    ],
    [
     "AI verification costs",
     "As computing gets cheaper, checking an answer can cost more than producing it. Generating and checking both use up resources. With a fixed budget, we have to decide how much to spend on each."
    ]
   ]
  },
  {
   "week": 7,
   "texts": [
    [
     "Countability",
     "Are there problems no computer can solve? Every program is a finite string, so we could list them all in order. Diagonalization shows that no such list can cover every yes/no problem. Some problems must have no program at all."
    ],
    [
     "Halting & its limits",
     "Can one program predict whether any other program will stop? A universal machine can run any program we give it, but we prove that no program can always predict halting. The proof runs a program on its own code. Guaranteed halting has a price, too. If every program in a language stops, and we can list and run them all, the language misses some computable function that always stops."
    ]
   ]
  },
  {
   "week": 8,
   "texts": [
    [
     "Recognizability",
     "Can we confirm every yes without always being able to confirm a no? A recognizer does that. It may run forever when the answer is no. A language has a recognizer exactly when a program can list its members. It is decidable exactly when both it and its complement have recognizers."
    ],
    [
     "Mapping reductions",
     "How can one impossible problem prove that another is impossible? A mapping reduction turns each input of one problem into an input of another and keeps the answer the same, yes or no. The program that does the translating must always stop."
    ]
   ]
  },
  {
   "week": 9,
   "texts": [
    [
     "Translate specifications",
     "Did you prove the right claim? A proof can fail because the claim was translated wrongly at the start. We review the order of “every” and “some,” practice negating claims, and compare symbols with plain English."
    ],
    [
     "Universal computation",
     "Does a faster machine compute more functions? No. Speed and power are different. If two machines can simulate each other, they compute the same functions, even when one takes much longer."
    ],
    [
     "Mapping reductions",
     "Why does the direction of a reduction matter? If A reduces to B, a solver for B also solves A. So to prove that B is undecidable, start from a problem A that is already known to be undecidable."
    ],
    [
     "Invariants & termination",
     "Where do loop proofs go wrong? Check that the invariant is true at the start, stays true on each pass and gives the right result at the end. Then prove separately that the loop stops."
    ],
    [
     "Decision classes",
     "What does a certificate prove? It shows that the answer to one input is yes. It must be short, and checking it must take polynomial time. Being able to check one quickly doesn’t mean that we can find one quickly."
    ]
   ]
  },
  {
   "week": 10,
   "texts": [
    [
     "Language descriptions",
     "Does a more powerful way to describe languages make them harder to compare? It can. An algorithm can decide whether two DFAs accept the same language. No algorithm can do that for all context-free grammars, or for all programs."
    ],
    [
     "Recognizability",
     "Can we catch every program that fails to halt on some input? TOTAL is the set of programs that halt on every input. We prove that its complement has no recognizer. TOTAL has none either, which we state without proof."
    ],
    [
     "Mapping reductions",
     "What can a program find out about other programs? Reducing HALT to TOTAL shows that the complement of TOTAL has no recognizer. Rice’s theorem covers questions about what programs compute. If the answer is yes for some programs and no for others, no algorithm can always decide it. Nor can one always tell whether a program will reach an error state."
    ],
    [
     "Limits of AI claims",
     "When does an AI failure show a permanent limit? One failed test only disproves a claim about that tool. An impossibility proof is stronger. It rules out every possible algorithm, including ones nobody has invented yet."
    ],
    [
     "Checking AI code",
     "How much should we trust generated code that passes its tests? One failing input proves the code wrong, but passing tests usually can’t prove it right. An invariant and a termination argument can, for every valid input."
    ]
   ]
  },
  {
   "week": 11,
   "texts": [
    [
     "Soundness & completeness",
     "Can proof settle every question in arithmetic? A system is sound if everything it proves is true. It is complete if it can prove or disprove every statement. Gödel, with a later strengthening by Rosser, showed that no consistent system with enough basic arithmetic is complete, as long as a program can list its axioms."
    ],
    [
     "Incompleteness",
     "Why do some true claims have no proof? Suppose a sound, checkable proof system could prove every true claim that a program runs forever. We could run a program and search for such a proof at the same time. One of the two would always finish. That would decide HALT, which is impossible."
    ],
    [
     "Decision classes",
     "How do time and memory limits sort problems? EXP holds the problems we can solve in exponential time. PSPACE holds the ones we can solve with a polynomial amount of memory. coNP holds the ones whose no answers have short certificates."
    ],
    [
     "Complements and coNP",
     "What happens to a reduction when we swap yes and no? It still works, as long as we swap the answers in both problems. UNSAT is SAT with the answers swapped, so it belongs to coNP."
    ]
   ]
  },
  {
   "week": 12,
   "texts": [
    [
     "NP-completeness",
     "What are the hardest problems in NP? They are the ones that every NP problem reduces to in polynomial time. Cook and Levin showed that SAT is one. To add another, show that it is in NP and reduce a known NP-complete problem to it. With two literals per clause (2-SAT), SAT is easy. With three (3-SAT), it is NP-complete."
    ]
   ]
  },
  {
   "week": 13,
   "texts": [
    [
     "NP-completeness",
     "What does a full NP-completeness proof need? We show that deciding whether two formulas differ is NP-complete. One assignment where they disagree is a short certificate. Comparing a formula with “always false” reduces SAT to this problem."
    ],
    [
     "FP & #P",
     "Can counting be hard when finding is easy? FP holds the functions we can compute in polynomial time. #P holds the ones that count the certificates a polynomial-time checker accepts. A monotone 2-SAT formula is easy to satisfy by making every variable true. Counting its solutions is #P-complete under polynomial-time Turing reductions."
    ],
    [
     "Completeness beyond NP",
     "Does a reduction keep the number of solutions the same? Not always. When we turn a circuit into clauses, we add a variable for each gate. Each satisfying input fixes those variables in exactly one way, so the count stays the same. We also finish a point from week 11. SAT is NP-complete, so UNSAT is coNP-complete."
    ]
   ]
  },
  {
   "week": 14,
   "texts": [
    [
     "NP-completeness",
     "How do we prove that a new problem is NP-complete? Vertex Cover asks whether some set of at most k vertices touches every edge of a graph. A proposed cover is quick to check, so the problem is in NP. We then reduce 3-SAT to it and prove both directions."
    ],
    [
     "Complexity landscape",
     "What else can we limit besides time? A map of complexity classes shows where memory, randomness and quantum computing fit. Planning is one application. If a robot’s actions always work, a fixed plan is enough. If they can fail, it needs a policy that says what to do in each situation."
    ],
    [
     "AI verification costs",
     "How much can we hand to AI if people must check the results? Human review takes time and can be wrong. We compare it with an ideal oracle that is always right, and we ask how new tools change the practical limits."
    ],
    [
     "Completeness beyond NP",
     "Why is counting the solutions of a 3-SAT formula as hard as any problem in #P? The checker for any #P problem can be written as a circuit, and each certificate it accepts is one satisfying input. Turning that circuit into clauses keeps the count the same. #3SAT is also in #P, so it is #P-complete."
    ]
   ]
  },
  {
   "week": 15,
   "texts": [
    [
     "Translate specifications",
     "Can you spot a familiar problem in a new setting? A precise specification helps. We match formal claims with plain English and ask what it would take to prove each claim false."
    ],
    [
     "Universal computation",
     "Can better AI tools overcome undecidability? No. By the Church–Turing thesis, a Turing machine can simulate any tool that follows a step-by-step procedure. Even with more time and memory, no program can decide halting in every case."
    ],
    [
     "Recognizability",
     "What can two one-sided procedures do together? One confirms every yes, and the other confirms every no. Run them in turns, one step at a time, and one of them must eventually answer. Together, they decide the language."
    ],
    [
     "Mapping reductions",
     "What makes an impossibility proof valid? The translation must always stop, and the new answer must be yes exactly when the original answer is yes. Then a solver for the new problem would also solve one we know is impossible."
    ],
    [
     "Invariants & termination",
     "How do we show that unfamiliar code is correct? Find an invariant that leads to the required result. Then find a quantity that drops on every pass but can’t drop forever. That shows that the loop stops."
    ],
    [
     "Incompleteness",
     "Which assumptions do the limits of proof depend on? Soundness means that the system never “proves” that a halting program runs forever. If every program that runs forever had a proof we could find and check, HALT would be decidable."
    ],
    [
     "Decision classes",
     "What does the evidence let us conclude? A polynomial-time algorithm puts a problem in P. A polynomial-time checker for short certificates puts it in NP. Neither one shows that the problem is hard."
    ],
    [
     "NP-completeness",
     "How do we defend an NP-completeness claim? Show that yes answers have short certificates we can check quickly. Then take a problem already known to be NP-hard and reduce it to the new one in polynomial time."
    ],
    [
     "FP & #P",
     "How can an easy question hide a hard counting problem? We compare deciding and counting on the same constraints. A count above zero shows that a solution exists, but it doesn’t tell us what the solution is."
    ],
    [
     "AI verification costs",
     "How should we update our view of an AI system as it changes? We compare verified results at different budgets. Better results are evidence, but they don’t prove that the system always works."
    ],
    [
     "Completeness beyond NP",
     "What carries over from yes/no problems to counting? A reduction can keep every yes and no correct and still change the number of solutions. If one solution turns into two, the count is wrong."
    ]
   ]
  }
 ],
 "breaks": [
  {
   "after": 9,
   "name": "Spring break",
   "text": "No class. We pick up again in week 10."
  }
 ],
 "rooms": {
  "1": {
   "id": "library",
   "title": "The hidden library",
   "desc": "A small, quiet library hidden behind a bookcase. You sit in a leather armchair in front of a second fire. Books cover every wall from floor to ceiling, and a lamp stands on a table to your left, next to a small cup of espresso, still steaming. A book and a film reel on the mantel open the week’s list of what to watch and read. Beside them a small brass model of a sun and one planet turns by itself. A cat is asleep on the hearth.",
   "why": "A plain library, because week 1 is about the basics everything else is built on: sets, functions, logic and graphs. Look for a scribbled note in every room. They are by N. P. Hardy, a student who was here before you, and together they tell a story.",
   "looks": [
    {
     "title": "A note between the books",
     "desc": "A scrap of lined paper sticks out from the books to the right of the fire. Someone has scribbled on it.",
     "text": "Week 1. I’m a student here, same as you. A bookcase just swung open by itself and there was a room behind it, like in that old game Myst. I’ll leave a note in every room I find.\nI give it two weeks.",
     "why": "Hardy’s first note. Myst is a 1993 computer game in which you explore a silent island and find hidden rooms behind walls and bookcases. This house borrows the idea."
    }
   ],
   "list": {
    "title": "Week 1: what to watch and read",
    "intro": [
     "Work through the four parts in order. In each part, watch the videos first, then read the matching sections of the textbook, Barak’s ",
     [
      "Introduction to Theoretical Computer Science",
      "https://introtcs.org/public/"
     ],
     ". Plan on 2.5 to 3.5 hours in total, including your notes."
    ],
    "parts": [
     [
      "1. Sets and functions",
      [
       [
        "Watch",
        "What is a Power Set?",
        "https://www.youtube.com/watch?v=0XNSBoqG-1s",
        " (4 min).",
        "Notation: here P(A) means the power set of A, the set of all its subsets. In part 2, P(x) means something different."
       ],
       [
        "Read",
        "sections 1.3 and 1.3.1",
        "https://introtcs.org/public/lec_00_1_math_background.html#reading-mathematical-texts",
        " on how to read a definition. Skip 1.3.2 and 1.3.3."
       ],
       [
        "Read",
        "section 1.4.1",
        "https://introtcs.org/public/lec_00_1_math_background.html#sets",
        " on sets in depth."
       ],
       [
        "Read",
        "section 1.4.3",
        "https://introtcs.org/public/lec_00_1_math_background.html#functionsec",
        " on functions in depth. Stop at “Basic facts about functions”.",
        "Wording: Barak says image for the set of outputs a function actually reaches. In this course we also call it the range. They mean the same thing here."
       ],
       [
        "Optional: watch",
        "Relations between two sets",
        "https://www.youtube.com/watch?v=0dzNlrNJYdc",
        " (7 min)."
       ]
      ]
     ],
     [
      "2. Logic",
      [
       [
        "Watch",
        "How to Read Logic",
        "https://www.youtube.com/watch?v=JVjv0CCzHok",
        " (28 min)."
       ],
       [
        "Watch",
        "Negating Statements with Multiple Quantifiers",
        "https://www.youtube.com/watch?v=jLVKV5LJjaw",
        " (9 min).",
        "Notation: here P(x) means “x has the property P”, so it is either true or false. The power set video used P(A) for a set of subsets. Both uses are common. To tell them apart, ask what the result is: a true or false statement, or a set."
       ],
       [
        "Read",
        "section 1.4.5",
        "https://introtcs.org/public/lec_00_1_math_background.html#secquantifiers",
        " on logic and quantifiers in depth. Its P(x) is a property, as in the negating video."
       ],
       [
        "Read",
        "section 1.4.7",
        "https://introtcs.org/public/lec_00_1_math_background.html#boundvarsec",
        " on parsing formulas in depth. Stop at the aside on mathematical and programming notation."
       ],
       [
        "Read",
        "section 1.5.3",
        "https://introtcs.org/public/lec_00_1_math_background.html#proofsbackgroundsec",
        " lightly. You only need the opening sentences of “Proofs of an implication” and “Proofs of equivalence”."
       ]
      ]
     ],
     [
      "3. Strings and languages",
      [
       [
        "Watch",
        "Introduction to Languages, Strings, and Operations",
        "https://www.youtube.com/watch?v=miOofcAiINM",
        " (6 min).",
        "Notation: the video writes the empty string as ε. Barak writes it as “”. They mean the same thing."
       ],
       [
        "Read",
        "section 1.4.2",
        "https://introtcs.org/public/lec_00_1_math_background.html#specialsets",
        " on special sets and strings."
       ],
       [
        "Read",
        "section 6.1.2",
        "https://introtcs.org/public/lec_05_infinite.html#languagessec",
        " on formal languages. It is very short."
       ]
      ]
     ],
     [
      "4. Graphs",
      [
       [
        "Read",
        "section 1.4.4",
        "https://introtcs.org/public/lec_00_1_math_background.html#graphsec",
        " lightly. You need the definitions of undirected and directed graphs, paths and cycles. Skip the lemmas and proofs."
       ]
      ]
     ]
    ],
    "end": "Skip sections 1.4.6, 1.4.8 and 1.4.9 this week. Section 1.7 lists the book’s notation if you need to look something up."
   }
  },
  "2": {
   "id": "vault",
   "title": "The hidden vault",
   "desc": "A steel vault behind Alan Turing’s portrait. Hundreds of small locked doors cover the walls from floor to ceiling, and small dials on them keep turning, trying one number after another. Four doors stand open. In the largest, a book, a film reel and a radio open the week’s list of what to watch and read. In one, a moth circles a lamp over an old logbook. In another, a clockwork mouse learns its way through a maze. In the last, a cat sits on a red blanket, looking out. A ladder on wheels leans on the wall; push it and it rolls along its rail and back. A brass model of a sun with two planets turns on a stand.",
   "why": "Week 2 is about finding an answer versus checking one. A locked safe shows the difference: finding the right number can mean trying them all, which is what the little dials keep doing. Checking one number takes a second. That’s also why the brass plate says “Finder & Checker, Safe Makers”.",
   "looks": [
    {
     "title": "A note on a locked door",
     "desc": "A scrap of paper is stuck to one of the locked doors. Someone has scribbled on it.",
     "text": "Week 2. Finding the number for a lock takes all night. Checking one takes a second. I tried 1-2-3-4-5 on forty doors, in case somebody was that lazy.\nOne door was open the whole time. I never looked up.",
     "why": "1-2-3-4-5 is a joke from the 1987 comedy Spaceballs, where a king picks it to protect a whole planet, and is told that only an idiot would put it on their luggage. The door Hardy missed is the one just above the note."
    },
    {
     "title": "A logbook, 1947",
     "desc": "An old logbook lies open by a tiny lamp. The left page follows one day, September 9, 1947: the machine stopped, a switch was stuck, and somebody looked inside. On the right page is a strip of tape with nothing under it but a faint mark, and the words “First actual case of bug being found. (A real moth! It has since flown off.)” A moth circles the lamp.",
     "why": "When a program goes wrong, we say it has a bug. In 1947 a computer at Harvard really did have one: a moth, stuck in one of its switches. The team taped it into their logbook and joked that it was the “first actual case of bug being found”. Engineers already said “bug” for a fault, so this was the first real insect. In our copy it got away. It’s the one at the lamp."
    },
    {
     "title": "The mouse that learns",
     "desc": "A clockwork mouse runs through a small brass maze toward a piece of cheese. The first time through, it takes every wrong turn. Then small lamps come on along the way it found, and from then on it goes straight to the cheese.",
     "why": "In 1950 Claude Shannon built a mechanical mouse that could learn a maze. It bumped its way to the end once, and after that it went straight there. The memory was in switches under the floor, not in the mouse. It was one of the first machines that learned from experience. Its name, Theseus, is from the Greek hero who found the way out of a maze."
    }
   ],
   "list": {
    "title": "Week 2: what to watch and read",
    "intro": [
     "Work through the parts in order. The textbook is Barak’s ",
     [
      "Introduction to Theoretical Computer Science",
      "https://introtcs.org/public/"
     ],
     ". Plan on about 4.5 to 5.5 hours in total, including the experiment, its one-time setup and writing up your framework."
    ],
    "parts": [
     [
      "1. Specifications and contracts",
      [
       [
        "Watch",
        "Exact Instructions Challenge",
        "https://www.youtube.com/watch?v=FN2RM-CHkuI",
        " (first 2.5 min). Stop at 2:28, after the dad has made two sandwiches."
       ],
       [
        "Watch",
        "Contracts: An Overview",
        "https://www.youtube.com/watch?v=WGt_4oKmB_U",
        " (first 4 min). Stop at 3:46. Buying a sandwich becomes a contract with a precondition and a postcondition."
       ],
       [
        "Watch",
        "Total Correctness",
        "https://www.youtube.com/watch?v=Xy7GTfEfIK4",
        " (first 3 min). Stop at 2:56."
       ],
       [
        "Read",
        "section 2.6",
        "https://introtcs.org/public/lec_02_representation.html#defining-computational-tasks-as-mathematical-functions",
        " on computational tasks."
       ],
       [
        "Read",
        "section 2.6.1",
        "https://introtcs.org/public/lec_02_representation.html#secimplvsspec",
        " on functions and programs in depth. Include the remark “Computation beyond functions”, even though it is marked optional.",
        "Wording: in the Total Correctness video, a function is a piece of code. In Barak, a function is the mathematical mapping, and the code is a program. Also, a partial function is undefined on some inputs, while partial correctness means any answer the program returns is right, but it might never return one."
       ]
      ]
     ],
     [
      "2. One formula, five problems",
      [
       [
        "Watch",
        "The Silent (R)evolution of SAT",
        "https://www.youtube.com/watch?v=8kSWh3m69-I",
        " (4 min). SAT is short for satisfiability: can we set the variables of a formula to true or false so that the whole formula is true? You don’t need to follow how the programs that solve it work."
       ],
       [
        "Watch",
        "The SAT problem",
        "https://www.youtube.com/watch?v=SAXGKCnOuP8",
        " (4 min). Its grid shows all 16 ways to set four variables.",
        "Wording: the video says interpretation, model and consistent. Barak says assignment, satisfying assignment and satisfiable. They mean the same things here. The video ends by calling SAT NP-complete. You can ignore that for now."
       ],
       [
        "Watch",
        "Decision, Search, and Optimization",
        "https://www.youtube.com/watch?v=bpEzOC-fZM4",
        " (first 4 min). Stop at 3:50.",
        "Two more kinds of problems matter in this course. A counting problem asks how many solutions there are. An enumeration problem asks for a list of all of them."
       ],
       [
        "Read",
        "section 12.2.1",
        "https://introtcs.org/public/lec_10_efficient_alg.html#sat",
        " on SAT. Stop at “2SAT”."
       ]
      ]
     ],
     [
      "3. From yes or no to a solution",
      [
       [
        "Watch",
        "P vs NP Explained",
        "https://www.youtube.com/watch?v=pQsdygaYcE4&t=533s",
        " from 8:53 to 11:40 (3 min). Listen for the difference between solving a puzzle and checking a finished one.",
        "Wording: for now, read P as “problems a computer can solve fast” and NP as “problems where a computer can check a solution fast”. We define both carefully in week 5."
       ],
       [
        "Watch",
        "Self-reducibility",
        "https://www.youtube.com/watch?v=M1O-7r7JgNs",
        " (8 min). It uses a program that only answers yes or no to find a full solution. The example is a problem about graphs.",
        "Wording: a vertex cover is a set of vertices that touches every edge. Cardinality means size, and k* is the size of the smallest vertex cover. The oracle is the program that answers yes or no. A Cook reduction solves one problem by asking a program for another problem. Polynomial time means fast. You can ignore Karp reductions for now."
       ],
       [
        "Read",
        "section 16.1",
        "https://introtcs.org/public/lec_14_PvsNP.html#search-to-decision-reduction",
        " lightly. You only need the two opening paragraphs and the “Proof Idea”. Skip the theorem, the algorithm and the full proof.",
        "Notation: this section assumes P = NP. For now, read that as “suppose we had a fast program that answers yes or no for 3SAT”. 3SAT is SAT with three literals in each clause. A literal is a variable, such as x₁, or its “not”, such as ¬x₁. We also write 3SAT as 3-SAT."
       ]
      ]
     ],
     [
      "4. Search and learning",
      [
       [
        "Watch",
        "Can humans make AI any better?",
        "https://www.youtube.com/watch?v=2hcsmtkSzIw",
        " (first 9 min). Stop at 9:22."
       ],
       [
        "Read",
        "The Bitter Lesson",
        "http://www.incompleteideas.net/IncIdeas/BitterLesson.html",
        " by Rich Sutton, about 1,100 words.",
        "Wording: in part 2, a search problem is a task that asks for a solution. Sutton’s search is a method that tries many possibilities using computing power."
       ]
      ]
     ],
     [
      "5. Experiment",
      [
       [
        "Download",
        "the class code",
        "https://github.com/dsu-cs/CSC-720-Spring-2027",
        " once for the whole semester: click the green Code button, then Download ZIP. You don’t need a GitHub account. You will run a program that solves a small formula by trying everything, and change one line. Plan on 40 to 60 minutes, plus about 15 minutes for setup the first time."
       ],
       [
        "Install",
        "Rust",
        "https://rustup.rs",
        " before you start. The downloads can take a while, so don’t leave this for the last evening."
       ]
      ]
     ]
    ],
    "end": "Skip the rest of chapters 2, 12 and 16 this week."
   }
  },
  "3": {
   "id": "exchange",
   "title": "The telephone exchange",
   "desc": "An old telephone exchange at the end of a dark passage. Switchboards line two walls, covered in small lamps and sockets, with colored cords plugged in and hanging everywhere. Nobody is there, but every few seconds a cord unplugs itself and finds another socket. On top of one board turns a brass model of a sun with three planets. On the nearest shelf a book, a film reel and a radio open the week’s list of what to watch and read. A red parrot sits in a ring over the desks and says back the clicks it hears, and a cat is asleep on top of a cabinet.",
   "why": "Before computers, people connected phone calls by hand, plugging cords into boards like these. Week 3 is about simple machines that work the same way: a signal comes in, the machine moves to a new state, and it remembers nothing else. The parrot fits right in. It repeats what it hears and doesn’t understand a word.",
   "looks": [
    {
     "title": "A note on the empty board",
     "desc": "A scrap of paper is pinned to the one switchboard with no cords. Someone has scribbled on it.",
     "text": "Week 3. The little brass sun has three planets now. One more every week. Something here is keeping count.\nI plugged in a cord. A very calm voice said, ‘I’m sorry, Dave. I’m afraid I can’t do that.’ My name isn’t Dave.",
     "why": "The calm voice is HAL 9000, the ship’s computer in the 1968 film 2001: A Space Odyssey. It says this line to an astronaut named Dave when it stops obeying him. The brass model is real: every room has one, with a planet for each week so far."
    }
   ],
   "list": {
    "title": "Week 3: what to watch and read",
    "intro": [
     "Work through the parts in order. The textbook is Barak’s ",
     [
      "Introduction to Theoretical Computer Science",
      "https://introtcs.org/public/"
     ],
     ". Plan on about 4 to 4.5 hours in total, including the experiment and writing up your framework."
    ],
    "parts": [
     [
      "1. Circuits and NAND",
      [
       [
        "Watch",
        "Understanding Logic Gates",
        "https://www.youtube.com/watch?v=INEtYZqtjTo",
        " (7 min).",
        "Notation: the video and Barak use 1 and 0 where week 2 used true and false."
       ],
       [
        "Read",
        "the opening of section 3.2",
        "https://introtcs.org/public/lec_03_computation.html#andornotsec",
        " on AND, OR and NOT."
       ],
       [
        "Read",
        "section 3.2.2",
        "https://introtcs.org/public/lec_03_computation.html#xoraonexample",
        " on XOR. Skip 3.2.1 and 3.2.3.",
        "Slip in the book: near the end of the proof in 3.2.2, the last formula says OR(NOT(w1), w3). It should say AND(NOT(w1), w3), as in the algorithm above it."
       ],
       [
        "Read",
        "section 3.3",
        "https://introtcs.org/public/lec_03_computation.html#booleancircuitsec",
        " on Boolean circuits lightly. Skip 3.3.1."
       ],
       [
        "Read",
        "sections 3.6 and 3.6.1",
        "https://introtcs.org/public/lec_03_computation.html#nandsec",
        " on NAND in depth. Skip 3.6.2.",
        "Section numbers: use the numbers on the chapter 3 page itself. The side menu on some other chapters’ pages is out of date and lists NAND as 3.5."
       ],
       [
        "Read",
        "section 3.6.3",
        "https://introtcs.org/public/lec_03_computation.html#nandcircsec",
        " on writing a circuit as a short program. Stop after the four-line example."
       ],
       [
        "Read",
        "the opening of section 4.4",
        "https://introtcs.org/public/lec_03a_computing_every_function.html#seccomputeallfunctions",
        " lightly. You only need the claim that circuits can compute every finite function, and how large the circuit may get. Skip 4.4.1 and 4.4.2."
       ]
      ]
     ],
     [
      "2. Finite automata",
      [
       [
        "Watch",
        "Computers Without Memory",
        "https://www.youtube.com/watch?v=vhiiia1_hC4",
        " (9 min).",
        "Wording: “without memory” means the machine remembers only which state it is in. That is a small, fixed amount of memory."
       ],
       [
        "Watch",
        "Deterministic Finite Automaton (DFA)",
        "https://www.youtube.com/watch?v=PK3wL7DXuuw",
        " (6 min)."
       ],
       [
        "Read",
        "section 6.2",
        "https://introtcs.org/public/lec_05_infinite.html#deterministic-finite-automata-optional",
        " on DFAs in depth, even though the book marks it optional. Stop at the exercise that begins “Prove that there is a DFA”.",
        "Wording: the videos say a machine recognizes a language. Barak says it computes a function that outputs 1 on exactly the strings in that language. They mean the same thing here. Notation: the DFA video lists five parts, with δ for the transition function and F for the accept states. Barak lists two, T and S, because the alphabet is always {0, 1} and the start state is always 0. In Barak, F is the function being computed."
       ],
       [
        "Read",
        "section 6.2.1",
        "https://introtcs.org/public/lec_05_infinite.html#anatomy-of-an-automaton-finite-vs.-unbounded",
        " on what stays fixed and what can grow. Skip 6.2.2."
       ],
       [
        "Watch",
        "Nondeterministic Finite Automaton (NFA)",
        "https://www.youtube.com/watch?v=W8Uu0inPmU8",
        " (7 min). Barak’s chapter doesn’t cover NFAs, so the videos are your source for them.",
        "Notation: Q is the set of states. P(Q) is its power set, from week 1: the set of all sets of states."
       ],
       [
        "Watch",
        "Non-Deterministic Automata",
        "https://www.youtube.com/watch?v=NhWDVqR4tZc&t=260s",
        " from 4:20 to 13:45. Coins on the states show how an NFA can be turned into a DFA.",
        "Wording: the speaker calls an NFA “magic” because it always guesses right. The exact rule is that it accepts a string if at least one path ends in an accept state."
       ]
      ]
     ],
     [
      "3. Regular expressions",
      [
       [
        "Watch",
        "Regular Expressions",
        "https://www.youtube.com/watch?v=528Jc3q86F8",
        " (first 8 min). Stop at 8:03. The part on Chomsky grammars is a first look at week 4. You can just listen to it."
       ],
       [
        "Watch",
        "Regex to NFA Conversion",
        "https://www.youtube.com/watch?v=VbR1mGdP99s",
        " (9 min). Follow the idea of building from small pieces. You don’t need to memorize the steps.",
        "Wording: the video says union. Barak says or, and writes it as |."
       ],
       [
        "Read",
        "section 6.3",
        "https://introtcs.org/public/lec_05_infinite.html#regexpsec",
        " on regular expressions in depth. Stop before 6.3.1.",
        "Notation: ∅ matches no strings at all. “” matches exactly one string, the empty one. The videos write the empty string as ε. Wording: the DFA video calls a language regular if a finite automaton recognizes it. Barak calls it regular if a regular expression matches it. The next reading says why these agree."
       ],
       [
        "Read",
        "the opening of section 6.4.2",
        "https://introtcs.org/public/lec_05_infinite.html#regdfaequivsec",
        " lightly. You need the statement of Theorem 6.17 and the paragraph after it. Skip the proof, 6.4.1 and 6.4.3."
       ],
       [
        "Read",
        "section 6.6",
        "https://introtcs.org/public/lec_05_infinite.html#answering-semantic-questions-about-regular-expressions",
        " lightly. You need the two questions in the introduction, the statement of Theorem 6.24 and its proof idea. Skip the proofs."
       ]
      ]
     ],
     [
      "Experiment",
      [
       [
        "Use",
        "the class code",
        "https://github.com/dsu-cs/CSC-720-Spring-2027",
        " you downloaded in week 2. You will run a small circuit and two small machines, change one thing in each, and see what breaks. Plan on 40 to 50 minutes."
       ]
      ]
     ]
    ],
    "end": "Skip the rest of chapters 3, 4 and 6 this week."
   }
  },
  "break": {
   "id": "holiday",
   "title": "Back on the ledge",
   "desc": "Spring break, on a bright, sunny morning. You are standing on a low shelf of rock beside the half bus, number 42, that you could see from the desk on your first day. A striped lawn chair with a towel over its arm faces the way you came. Across the fog and above you is the ledge itself: the desk, the machine and the ring of wire, seen from behind, with a rope bridge hanging between it and the bus. A tea mug is chained to a crate beside the chair, with a postcard next to it. A book, a film reel and a radio sit on a longer crate, and beside them a tiny brass sun turns with nine planets. A cat sits on a warm rock and three kittens keep it company. There is nothing you have to do.",
   "looks": [
    {
     "title": "A postcard by the lawn chair",
     "desc": "A postcard on the crate beside the chair, with a stamp of a yellow bus and a postmark that says 42.",
     "text": "Dear whoever finds my notes,\nI took the number 42 bus to get away from the house. Don’t panic, I brought a towel. It dropped me right back where I started.\nI can see the desk from here, and the ring I walked through. I waved at the ring. I’m fairly sure it waved back.\nWish you were here. Oh. You are.",
     "why": "42, “Don’t panic” and the towel are all from The Hitchhiker’s Guide to the Galaxy, a comic science fiction story by Douglas Adams. A towel is the most useful thing a traveler can carry, and 42 is the answer to life, the universe and everything. Nobody knows the question."
    }
   ]
  }
 }
};
