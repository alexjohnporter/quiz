import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Quiz App</h1>
      <p>Real-time multiplayer quizzes. Enter a room code to join.</p>
    </main>
  )
}
