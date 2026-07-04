from typing import Optional, List, Dict, Any, Callable, Awaitable
import asyncio
import time


class PipelineStep:
    def __init__(self, name: str, func: Callable[..., Awaitable[Any]], depends_on: Optional[List[str]] = None):
        self.name = name
        self.func = func
        self.depends_on = depends_on or []
        self.result = None
        self.error = None
        self.start_time = 0.0
        self.end_time = 0.0

    @property
    def duration_ms(self) -> float:
        return (self.end_time - self.start_time) * 1000


class AnalysisPipeline:
    def __init__(self, name: str):
        self.name = name
        self.steps: Dict[str, PipelineStep] = {}

    def add_step(self, step: PipelineStep) -> "AnalysisPipeline":
        self.steps[step.name] = step
        return self

    async def execute(self, context: Dict[str, Any]) -> Dict[str, Any]:
        results = {}
        timings = {}
        for step_name, step in self.steps.items():
            step.start_time = time.time()
            try:
                deps_results = {dep: results[dep] for dep in step.depends_on if dep in results}
                args = {**context, **deps_results}
                step.result = await step.func(**args)
                results[step_name] = step.result
            except Exception as e:
                step.error = str(e)
                results[step_name] = {"error": str(e)}
            step.end_time = time.time()
            timings[step_name] = step.duration_ms
        return {"results": results, "timings": timings, "total_time_ms": sum(timings.values())}

    def get_step(self, name: str) -> Optional[PipelineStep]:
        return self.steps.get(name)


class ParallelPipeline:
    def __init__(self):
        self.pipelines: Dict[str, AnalysisPipeline] = {}

    def add_pipeline(self, pipeline: AnalysisPipeline) -> "ParallelPipeline":
        self.pipelines[pipeline.name] = pipeline
        return self

    async def execute_all(self, context: Dict[str, Any]) -> Dict[str, Any]:
        tasks = {name: pipeline.execute(context) for name, pipeline in self.pipelines.items()}
        results = await asyncio.gather(*tasks.values(), return_exceptions=True)
        output = {}
        for name, result in zip(tasks.keys(), results):
            if isinstance(result, Exception):
                output[name] = {"error": str(result)}
            else:
                output[name] = result
        return output
