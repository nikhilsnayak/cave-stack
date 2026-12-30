import { tester } from '#lib/tester.ts';

import { nameKeysAfterTheClass } from './name-keys-after-the-class.ts';

tester.run('name-keys-after-the-class', nameKeysAfterTheClass, {
  valid: [
    "class CreateTodo extends Command.Service()('Todo/CreateTodo', {}) {}",
    "class Todos extends Query.Service()('Todo/Todos', {}) {}",
    "class CreateTodo extends UiRpc.CommandService()('Todo/CreateTodo', {}) {}",
    "class Todos extends UiRpc.QueryService()('Todo/Todos', {}) {}",
    "class Gate extends Context.Service()('@cave-stack/web/app.test/Gate') {}",
    "const RefetchTodos = Command.make('Todo/RefetchTodos', { args: {} }, f);",
  ],
  invalid: [
    "class RenameTodo extends Command.Service()('Other/Mismatch', {}) {}",
    "class Todos extends Query.Service()('Todos', {}) {}",
    "class Todos extends Query.Service()('todo/Todos', {}) {}",
    "class RenameTodo extends UiRpc.CommandService()('Todo/Mismatch', {}) {}",
    "class Todos extends UiRpc.QueryService()('Todo/Mismatch', {}) {}",
    "const RefetchTodos = Command.make('Todo/Refetch', { args: {} }, f);",
  ].map((code) => ({ code, errors: [{ messageId: 'keyByName' }] })),
});
