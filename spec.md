You see here a basic vue+vite+ts+daisy+tailwind boilerplate.
Build a prototype for teachers to build learn paths.

Basically all you have to know you can find in [the backend API guide](BACKEND_API_GUIDE.md)

Allow:

- login
- logout
- basic dashboard
- allow CRUD operations on paths, but always user-bound (you can only see/edit/delete your own paths).
- build a nice editor to edit paths, being able to re-sort steps, expand and collapse steps (to see their blocks), easily edit blocks in obvious ways. KISS though, I don't want to spend the rest of my week fixing state issues. Especially for this feature, build self-contained components and functions and follow relevant patterns such as state machines. 

## Guidelines

- Keep design lean. Use cards, wrapper divs and containers ONLY when necessary
- Keep style consistent across the code base
- Setup eslint and ensure green linter (not by disabling it, but by writing clean code)
- Keep files, functions and classes SHORT, with a single purpose, on one abstraction layer. Split complex functionality when called for.
- Do not hallucinate features I did not ask for
- Keep copy and micro-copy short and to the point. Avoid waffling, avoid marketing speak, and avoid labelling everything with triple redundancy.
- make sure UI looks neat. Always put a form input BELOW the label in a new line. Responsive design.
- Actually use Daisy+Tailwind. No manual CSS unless avoidable
- Use lucide icons (installed)
- use router, keep pages neat 
- make sure to implement rxDB and backend sync
- keep auth basic, but working