# Imagem da API para o Render (render.yaml na raiz do repositório).
# Build: compila o jar com o Maven Wrapper. Execução: só o JRE.

FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --uid 10001 api
COPY --from=build /app/target/back-0.0.1-SNAPSHOT.jar app.jar
USER api
# O plano gratuito do Render tem 512 MB: o heap usa no máximo 75% disso
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 3002
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
