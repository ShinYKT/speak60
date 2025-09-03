# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - heading "Matching Platform" [level=1] [ref=e5]
      - heading "アカウントにログイン" [level=2] [ref=e6]
    - generic [ref=e7]:
      - generic [ref=e8]:
        - generic [ref=e9]:
          - generic [ref=e10]: メールアドレス
          - textbox "your@example.com" [ref=e12]
        - generic [ref=e13]:
          - generic [ref=e14]: パスワード
          - generic [ref=e15]:
            - textbox "パスワードを入力" [ref=e16]
            - button [ref=e19] [cursor=pointer]:
              - img [ref=e20] [cursor=pointer]
      - generic [ref=e23]:
        - generic [ref=e24]:
          - checkbox "ログイン状態を保持" [ref=e25]
          - generic [ref=e26]: ログイン状態を保持
        - link "パスワードを忘れた方" [ref=e28] [cursor=pointer]:
          - /url: /auth/forgot-password
      - button "ログイン" [ref=e29] [cursor=pointer]
      - generic [ref=e31]:
        - text: アカウントをお持ちでない方は
        - link "新規登録" [ref=e32] [cursor=pointer]:
          - /url: /auth/register
  - alert [ref=e33]
```