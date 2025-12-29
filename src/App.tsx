import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/ui'
import { HomePage, GamesPage, ReviewsPage, NewReviewPage } from './pages'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/reviews/new" element={<NewReviewPage />} />
      </Route>
    </Routes>
  )
}

export default App
