# 보안 정책

취약점은 공개 이슈나 PR이 아니라 이 저장소의 **Security → Report a vulnerability**(비공개 신고)로 알려 주세요. 무엇이 문제인지, 재현 방법, 안드로이드·Spotify·앱 버전을 적어 주시고 API 키나 계정 토큰은 넣지 마세요.

후리가나와 번역 코드의 문제는 [lyrics-furigana 저장소](https://github.com/Repturret/lyrics-furigana/security)에 신고해 주세요.

## 알려진 설계상의 한계

- API 키는 앱 저장소에 암호화 없이 저장됩니다.
- 앱은 켤 때 `release` 브랜치의 화면 파일을 받아 서명 확인 없이 띄웁니다.
