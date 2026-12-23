export default function Login() {
  return (
    <main>
      <h1>Prisijungimas</h1>
      <form method="post" action="/login">
        <label>
          Vartotojo vardas
          <input name="username" type="text" />
        </label>
        <label>
          Slaptažodis
          <input name="password" type="password" />
        </label>
        <button type="submit">Prisijungti</button>
      </form>
    </main>
  )
}
