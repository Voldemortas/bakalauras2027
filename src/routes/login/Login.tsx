export default function Login() {
  return (
    <main className="login">
      <section className="login-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Prisijungimas</h1>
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
      </section>
    </main>
  )
}
